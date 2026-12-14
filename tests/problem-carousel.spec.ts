import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Problem rebuild (staged only, >=768px wide, >=640px tall):
//  - Problem shares the one pinned stage with hero/proof; the
//    proof -> Problem hand-off is an in-place swipe scrubbed
//    over HANDOFF_VH=1vh starting 4.5vh into the stage pin.
//  - Intro hold 1vh, then the card carousel: N steps of
//    STEP_VH=0.8vh. The reticle centre stays fixed at the
//    top-right corner just under the header through the whole
//    Problem view, and cards ride the ring arc (top-right
//    corners on the circle radius Rc = R + 24px around it).
//  - BIG (>=1200px): text column right edge at 34vw, cards from
//    47vw, width set by the problem-hold ring radius + 24px gap.
//  - SMALL (768-1199px): stacked, cards clipped at the lead bottom.

const STEP_VH = 0.8;
const HANDOFF_VH = 1;
const BASE_PIN_VH = 4.5;
const GAP = 24;

async function gotoStaged(page: Page) {
  await page.goto("/", { waitUntil: "load" });
  await page.waitForFunction(
    () =>
      document
        .querySelector("[data-hero-stage]")
        ?.classList.contains("is-staged"),
    null,
    { timeout: 20000 },
  );
  await page.waitForTimeout(900);
}

async function wheelTo(page: Page, targetY: number) {
  for (let i = 0; i < 300; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (Math.abs(y - targetY) <= 1) return;
    const step = Math.sign(targetY - y) * Math.min(300, Math.abs(targetY - y));
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(60);
  }
}

async function settleAt(page: Page, targetY: number) {
  await wheelTo(page, targetY);
  let prev = -1;
  for (let i = 0; i < 50; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (Math.abs(y - prev) < 0.5 && Math.abs(y - targetY) <= 2) return y;
    prev = y;
    await page.waitForTimeout(120);
  }
  return page.evaluate(() => window.scrollY);
}

async function landmarks(page: Page) {
  return page.evaluate(
    ({ basePinVh, handoffVh }) => {
      const stage = document.querySelector(
        "[data-hero-stage]",
      ) as HTMLElement;
      const spacer = stage.parentElement as HTMLElement;
      const headerH = document
        .querySelector("header")!
        .getBoundingClientRect().height;
      const vh = window.innerHeight;
      const start = spacer.offsetTop - headerH;
      const dist = spacer.offsetHeight - stage.offsetHeight;
      const handoffStart = start + basePinVh * vh;
      const handoffEnd = handoffStart + handoffVh * vh;
      return {
        headerH,
        vh,
        vw: document.documentElement.clientWidth,
        start,
        dist,
        end: start + dist,
        handoffStart,
        handoffEnd,
        introHold: handoffEnd + 0.85 * vh,
        carouselStart: handoffEnd + vh,
      };
    },
    { basePinVh: BASE_PIN_VH, handoffVh: HANDOFF_VH },
  );
}

interface CardState {
  x: number;
  y: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  opacity: number;
  visibility: string;
}

async function problemState(page: Page) {
  return page.evaluate(() => {
    const rect = (sel: string) => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom };
    };
    const problem = document.querySelector(
      "[data-section='problem']",
    ) as HTMLElement;
    const cards = [...problem.querySelectorAll("[data-ix='large']")].map(
      (el) => {
        const b = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return {
          x: b.x,
          y: b.top,
          right: b.right,
          bottom: b.bottom,
          width: b.width,
          height: b.height,
          opacity: Number(cs.opacity),
          visibility: cs.visibility,
        };
      },
    );
    const wrap = document.querySelector("[data-hero-bg]") as HTMLElement;
    const wb = wrap.getBoundingClientRect();
    const viewport = problem.querySelector(
      ".challenge-viewport",
    ) as HTMLElement;
    const vb = viewport.getBoundingClientRect();
    const wordOpacities = (root: Element | null) =>
      root
        ? [...root.querySelectorAll(":scope > div > div")].map(
            (el) => Number(getComputedStyle(el).opacity),
          )
        : [];
    const proofHeading = document.querySelector("[data-proof-heading]");
    const problemHeading = problem.querySelector("h2");
    return {
      eyebrow: rect("[data-section='problem'] [data-ix='eyebrow']"),
      text: rect("[data-section='problem'] .problem-text"),
      lead: rect("[data-section='problem'] [data-ix='lead']"),
      h2: rect("[data-section='problem'] h2"),
      sectionTop: problem.getBoundingClientRect().top,
      viewportRect: { x: vb.x, y: vb.top, w: vb.width, h: vb.height },
      viewportOverflow: getComputedStyle(viewport).overflow,
      style: problem.getAttribute("style") ?? "",
      varW: getComputedStyle(problem).getPropertyValue(
        "--challenge-card-width",
      ),
      cards,
      reticle: {
        cx: wb.x + wb.width / 2,
        cy: wb.y + wb.height / 2,
        radius: (wb.width * 290) / 600,
      },
      proofWordOpacities: wordOpacities(proofHeading),
      problemWordOpacities: wordOpacities(problemHeading),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
}

const visibleCards = (cards: CardState[]) =>
  cards.filter((c) => c.opacity > 0.5 && c.visibility !== "hidden");

const avg = (xs: number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;

test.describe("problem BIG layout and arc", () => {
  test.setTimeout(600000);
  test("34vw text, 47vw cards, S=3 at 1900x970, corners on Rc, clearance 24", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    // Stage pin: 4.5vh base + 1vh hand-off + 1vh intro hold +
    // 4 * 0.8vh carousel steps.
    expect(
      Math.abs(lm.dist - lm.vh * (BASE_PIN_VH + HANDOFF_VH + 1 + 4 * STEP_VH)),
    ).toBeLessThan(3);

    await settleAt(page, lm.introHold);
    const s = await problemState(page);
    expect(s.text).not.toBeNull();
    expect(Math.abs(s.text!.x - 24)).toBeLessThanOrEqual(2);
    expect(Math.abs(s.text!.right - 0.34 * 1900)).toBeLessThanOrEqual(
      0.02 * 1900,
    );
    expect(s.text!.y - (s.eyebrow!.y + s.eyebrow!.h)).toBeGreaterThanOrEqual(
      16,
    );
    const vis = visibleCards(s.cards);
    expect(vis).toHaveLength(3); // S = 3 at 1900x970
    expect(s.cards[3].opacity).toBe(0); // 4th parked hidden
    expect(Math.abs(s.cards[0].x - 0.47 * 1900)).toBeLessThanOrEqual(2);
    for (const c of s.cards) {
      expect(Math.abs(c.height - 210)).toBeLessThanOrEqual(3);
    }
    // Rest arc: top-right corners on the circle radius Rc around
    // the fixed centre C=(vw, headerH); right edges strictly
    // increasing downward; clearance to the ring exactly GAP.
    const C = { x: s.reticle.cx, y: s.reticle.cy };
    expect(Math.abs(C.x - 1900)).toBeLessThanOrEqual(2);
    expect(Math.abs(C.y - lm.headerH)).toBeLessThanOrEqual(2);
    const Rc = s.reticle.radius + GAP;
    for (const c of vis) {
      const d = Math.hypot(c.right - C.x, c.y - C.y);
      expect(Math.abs(d - Rc)).toBeLessThanOrEqual(3);
    }
    expect(vis[1].right).toBeGreaterThan(vis[0].right);
    expect(vis[2].right).toBeGreaterThan(vis[1].right);
    const ringLeft = s.reticle.cx - s.reticle.radius;
    const clearance = ringLeft - vis[0].right;
    expect(clearance).toBeGreaterThanOrEqual(20);
    expect(clearance).toBeLessThanOrEqual(28);
    // Spacing: H2 sits 16-24px lower than the old 64px offset
    // (now 5.25rem), H2 -> lead gap 48-60px (mb-14), eyebrow clear.
    const OLD_H2_OFFSET = 64;
    const h2Offset = s.h2!.y - s.sectionTop;
    expect(h2Offset - OLD_H2_OFFSET).toBeGreaterThanOrEqual(16);
    expect(h2Offset - OLD_H2_OFFSET).toBeLessThanOrEqual(24);
    const h2LeadGap = s.lead!.y - s.h2!.bottom;
    expect(h2LeadGap).toBeGreaterThanOrEqual(48);
    expect(h2LeadGap).toBeLessThanOrEqual(60);
    expect(s.eyebrow!.bottom).toBeLessThanOrEqual(s.h2!.y);
    // No card box visible above the header bottom at rest.
    for (const c of vis) expect(c.y).toBeGreaterThanOrEqual(lm.headerH - 2);
    // Clip wrapper: top at the header bottom, right at vw.
    expect(Math.abs(s.viewportRect.y - lm.headerH)).toBeLessThanOrEqual(2);
    expect(Math.abs(s.viewportRect.x + s.viewportRect.w - 1900)).toBeLessThanOrEqual(2);
    expect(s.viewportOverflow).toBe("clip");
    expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);

    const axe = await new AxeBuilder({ page }).analyze();
    const serious = axe.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(serious.map((v) => v.id)).toEqual([]);
  });
});

test.describe("problem hand-off", () => {
  test.setTimeout(600000);
  test("in-place swipe: monotone opacities, no H2 overlap, reticle rises right edge, masks", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);

    // Masks: staged text blocks clip overflow.
    const masks = await page.evaluate(() => {
      const cs = (el: Element | null) =>
        el ? getComputedStyle(el).overflowY : "";
      return {
        proofH2: cs(document.querySelector("[data-proof-heading]")),
        proofEyebrow: cs(document.querySelector("[data-proof-eyebrow]")),
        problemH2: cs(document.querySelector("[data-section='problem'] h2")),
        problemLead: cs(
          document.querySelector("[data-section='problem'] [data-ix='lead']"),
        ),
      };
    });
    expect(masks).toEqual({
      proofH2: "hidden",
      proofEyebrow: "hidden",
      problemH2: "hidden",
      problemLead: "hidden",
    });

    const samples: {
      y: number;
      proofAvg: number;
      problemAvg: number;
      stageTop: number;
      cx: number;
      cy: number;
    }[] = [];
    for (
      let target = lm.handoffStart;
      ;
      target += 20
    ) {
      const t = Math.min(target, lm.handoffEnd);
      await settleAt(page, t);
      const s = await problemState(page);
      samples.push({
        y: t,
        proofAvg: avg(s.proofWordOpacities),
        problemAvg: avg(s.problemWordOpacities),
        stageTop: s.sectionTop,
        cx: s.reticle.cx,
        cy: s.reticle.cy,
      });
      if (t >= lm.handoffEnd) break;
    }
    expect(samples.length).toBeGreaterThan(30);
    let overlapCount = 0;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      // Stage top fixed within 1px for the whole hand-off.
      expect(Math.abs(s.stageTop - lm.headerH)).toBeLessThanOrEqual(1);
      // Reticle centre on the right edge, rising monotonically
      // from the proof corner to the header bottom.
      expect(Math.abs(s.cx - 1900)).toBeLessThanOrEqual(2);
      expect(s.cy).toBeGreaterThanOrEqual(lm.headerH - 2);
      expect(s.cy).toBeLessThanOrEqual(970 + 2);
      if (i > 0) {
        expect(s.proofAvg).toBeLessThanOrEqual(samples[i - 1].proofAvg + 0.02);
        expect(s.problemAvg).toBeGreaterThanOrEqual(
          samples[i - 1].problemAvg - 0.02,
        );
        expect(s.cy).toBeLessThanOrEqual(samples[i - 1].cy + 2);
      }
      // The two H2s are never both substantially visible.
      expect(s.proofAvg > 0.5 && s.problemAvg > 0.5).toBe(false);
      if (s.proofAvg > 0.05 && s.problemAvg > 0.05) overlapCount++;
    }
    expect(overlapCount / samples.length).toBeLessThanOrEqual(0.1);
    expect(Math.abs(samples[0].cy - 970)).toBeLessThanOrEqual(4);
    // The glue follows the rendered (smoothed) scroll; poll the
    // final centre until the smoother tail settles.
    let settledCy = samples[samples.length - 1].cy;
    for (let i = 0; i < 40; i++) {
      if (Math.abs(settledCy - lm.headerH) <= 4) break;
      await page.waitForTimeout(200);
      const s = await problemState(page);
      settledCy = s.reticle.cy;
    }
    expect(Math.abs(settledCy - lm.headerH)).toBeLessThanOrEqual(4);
    expect(samples[samples.length - 1].problemAvg).toBeGreaterThan(0.9);
  });
});

test.describe("problem carousel mechanics", () => {
  test.setTimeout(600000);
  test("steps advance, entering monotonic, no overlap, on-arc, text fixed, empty at end, reverse", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    await settleAt(page, lm.introHold);
    const intro = await problemState(page);

    const enteringX: number[] = [];
    for (const lu of [0.3, 0.5, 0.7, 0.9]) {
      await settleAt(page, lm.carouselStart + lu * STEP_VH * lm.vh);
      const s = await problemState(page);
      enteringX.push(s.cards[3].x);
      const rendered = s.cards.filter(
        (c) => c.opacity > 0.5 && c.right > 0 && c.x < 1900,
      );
      for (let i = 0; i < rendered.length; i++) {
        for (let j = i + 1; j < rendered.length; j++) {
          const a = rendered[i];
          const b = rendered[j];
          const overlapX =
            Math.min(a.right, b.right) - Math.max(a.x, b.x);
          const overlapY =
            Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
          expect(overlapX <= 0.5 || overlapY <= 0.5).toBe(true);
        }
      }
      // On-arc cards (entered, corner within the circle's reach)
      // keep their top-right corner on radius Rc mid-step too.
      const Rc = s.reticle.radius + GAP;
      const enteringIndex = 3;
      s.cards.forEach((c, idx) => {
        if (idx >= enteringIndex || c.opacity < 0.5) return;
        const dy = c.y - s.reticle.cy;
        if (Math.abs(dy) >= Rc) return;
        const d = Math.hypot(c.right - s.reticle.cx, dy);
        expect(Math.abs(d - Rc)).toBeLessThanOrEqual(3);
      });
      expect(Math.abs(s.text!.x - intro.text!.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(s.text!.y - intro.text!.y)).toBeLessThanOrEqual(2);
      expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);
    }
    for (let i = 1; i < enteringX.length; i++) {
      expect(enteringX[i]).toBeLessThan(enteringX[i - 1]);
    }
    expect(enteringX[0]).toBeGreaterThanOrEqual(1900 - 2);

    await settleAt(page, lm.carouselStart + STEP_VH * lm.vh + 10);
    const after1 = await problemState(page);
    expect(after1.cards[0].bottom).toBeLessThanOrEqual(lm.headerH + 1);
    expect(Math.abs(after1.cards[1].y - lm.headerH)).toBeLessThan(3);

    await settleAt(page, lm.end - 2);
    const fin = await problemState(page);
    expect(fin.cards.every((c) => c.bottom <= lm.headerH + 1)).toBe(true);
    const leadOpacity = await page.evaluate(() => {
      const el = document.querySelector(
        "[data-section='problem'] [data-ix='lead']",
      ) as HTMLElement;
      return Number(getComputedStyle(el).opacity);
    });
    expect(leadOpacity).toBe(1);

    await settleAt(page, lm.introHold);
    const back = await problemState(page);
    expect(Math.abs(back.cards[0].y - lm.headerH)).toBeLessThan(3);
    expect(back.cards[0].opacity).toBe(1);
    expect(Math.abs(back.reticle.cx - 1900)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.reticle.cy - lm.headerH)).toBeLessThanOrEqual(2);
  });

  test("reticle centre fixed during the carousel, same size, reverses", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    const at = async (p: number) => {
      await settleAt(page, lm.carouselStart + p * (lm.end - lm.carouselStart));
      let s = await problemState(page);
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(200);
        const next = await problemState(page);
        const stable =
          Math.abs(next.reticle.cx - s.reticle.cx) <= 1 &&
          Math.abs(next.reticle.cy - s.reticle.cy) <= 1;
        s = next;
        if (stable) break;
      }
      return s;
    };
    const p0 = await at(0);
    expect(Math.abs(p0.reticle.cx - 1900)).toBeLessThanOrEqual(2);
    expect(Math.abs(p0.reticle.cy - lm.headerH)).toBeLessThanOrEqual(2);
    for (const p of [0.25, 0.5, 0.75, 1]) {
      const s = await at(p);
      expect(Math.abs(s.reticle.cx - 1900)).toBeLessThanOrEqual(2);
      expect(Math.abs(s.reticle.cy - lm.headerH)).toBeLessThanOrEqual(2);
      expect(Math.abs(s.reticle.radius - p0.reticle.radius)).toBeLessThan(3);
    }
    const back50 = await at(0.5);
    expect(Math.abs(back50.reticle.cx - p0.reticle.cx)).toBeLessThanOrEqual(2);
    expect(Math.abs(back50.reticle.cy - p0.reticle.cy)).toBeLessThanOrEqual(2);
  });
});

test.describe("problem SMALL layout", () => {
  test.setTimeout(600000);
  test("948x970 stacked: S=2, clip at lead bottom, width by ring, centre fixed", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 948, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    await settleAt(page, lm.introHold);
    const s = await problemState(page);
    expect(Math.abs(s.text!.x - 16)).toBeLessThanOrEqual(2);
    expect(s.text!.w).toBeGreaterThan(900 - 2);
    expect(Math.abs(s.viewportRect.y - s.lead!.bottom)).toBeLessThanOrEqual(3);
    expect(Math.abs(s.viewportRect.x - 16)).toBeLessThanOrEqual(2);
    const vis = visibleCards(s.cards);
    // S = 2 at 948x970 after the spacing change (lead bottom
    // moved down 44px: 20px offset + 24px gap), was 3.
    expect(vis).toHaveLength(2);
    expect(vis[0].y).toBeGreaterThanOrEqual(s.lead!.bottom - 3);
    const h2OffsetSmall = s.h2!.y - s.sectionTop;
    expect(h2OffsetSmall).toBeGreaterThanOrEqual(80);
    expect(h2OffsetSmall).toBeLessThanOrEqual(88);
    const gapSmall = s.lead!.y - s.h2!.bottom;
    expect(gapSmall).toBeGreaterThanOrEqual(48);
    expect(gapSmall).toBeLessThanOrEqual(60);
    // First slot corner on the arc; lower slots clamp at the
    // right edge where the small ring's circle no longer reaches
    // (corner depth below C exceeds Rc).
    const Rc = s.reticle.radius + GAP;
    const d0 = Math.hypot(vis[0].right - s.reticle.cx, vis[0].y - s.reticle.cy);
    expect(Math.abs(d0 - Rc)).toBeLessThanOrEqual(3);
    expect(Math.abs(s.reticle.cx - 948)).toBeLessThanOrEqual(2);
    expect(Math.abs(s.reticle.cy - lm.headerH)).toBeLessThanOrEqual(2);
    expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);

    // Mid-carousel the centre is still fixed and no card shows
    // above the clip top (lead bottom) inside the viewport.
    await settleAt(page, lm.carouselStart + 0.5 * STEP_VH * lm.vh);
    const mid = await problemState(page);
    expect(Math.abs(mid.reticle.cx - 948)).toBeLessThanOrEqual(2);
    expect(Math.abs(mid.reticle.cy - lm.headerH)).toBeLessThanOrEqual(2);
    expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);
  });

  test("1024x768 stacked: S=1", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    await settleAt(page, lm.introHold);
    const s = await problemState(page);
    const vis = visibleCards(s.cards);
    expect(vis).toHaveLength(1); // S = 1 at 1024x768
    expect(s.cards[1].opacity).toBe(0);
    expect(Math.abs(s.viewportRect.y - s.lead!.bottom)).toBeLessThanOrEqual(3);
    expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);
  });
});

test.describe("problem spacing at 1280x720", () => {
  test.setTimeout(600000);
  test("lead clear of the bottom edge, gap 48-60, corners on circle", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    await settleAt(page, lm.introHold);
    const s = await problemState(page);
    const gap = s.lead!.y - s.h2!.bottom;
    expect(gap).toBeGreaterThanOrEqual(48);
    expect(gap).toBeLessThanOrEqual(60);
    // Lead must not touch the bottom of the view.
    expect(s.lead!.bottom).toBeLessThan(720 - 24);
    expect(s.eyebrow!.bottom).toBeLessThanOrEqual(s.h2!.y);
    const Rc = s.reticle.radius + GAP;
    for (const c of visibleCards(s.cards)) {
      const d = Math.hypot(c.right - s.reticle.cx, c.y - s.reticle.cy);
      expect(Math.abs(d - Rc)).toBeLessThanOrEqual(3);
    }
  });
});

// Masked SplitText reveals scrubbed with the reticle travel.
// Animated units are the inner elements inside SplitText masks
// (root > mask div > unit div).
async function unitStates(page: Page, rootSelector: string) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return [];
    return [...root.querySelectorAll(":scope > div > div")].map((el) => {
      const cs = getComputedStyle(el);
      const m = new DOMMatrixReadOnly(cs.transform);
      return { opacity: Number(cs.opacity), ty: m.f, h: el.getBoundingClientRect().height };
    });
  }, rootSelector);
}

const unitAvg = (units: { opacity: number }[]) =>
  units.length ? units.reduce((a, u) => a + u.opacity, 0) / units.length : 0;

test.describe("masked text reveals", () => {
  test.setTimeout(900000);

  test("proof reveal: order, monotonic, complete by travel end, aria intact", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    const baseStart = lm.start;
    const fractions = [0.3, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7];
    const series: Record<string, number[]> = {
      eyebrow: [],
      heading: [],
      cardText: [],
    };
    for (const f of fractions) {
      await settleAt(page, baseStart + f * BASE_PIN_VH * lm.vh);
      series.eyebrow.push(unitAvg(await unitStates(page, "[data-proof-eyebrow]")));
      series.heading.push(unitAvg(await unitStates(page, "[data-proof-heading]")));
      const cardUnits = (
        await Promise.all(
          [0, 1, 2].map(async (i) => {
            const h = await unitStates(
              page,
              `[data-proof-card]:nth-of-type(${i + 1}) h2`,
            );
            const p = await unitStates(
              page,
              `[data-proof-card]:nth-of-type(${i + 1}) p`,
            );
            return [...h, ...p];
          }),
        )
      ).flat();
      series.cardText.push(unitAvg(cardUnits));
    }
    for (const key of Object.keys(series)) {
      const arr = series[key];
      for (let i = 1; i < arr.length; i++) {
        expect(arr[i]).toBeGreaterThanOrEqual(arr[i - 1] - 0.03);
      }
    }
    const firstAt = (arr: number[]) => arr.findIndex((v) => v > 0.05);
    expect(firstAt(series.eyebrow)).toBeGreaterThanOrEqual(0);
    expect(firstAt(series.heading)).toBeGreaterThanOrEqual(
      firstAt(series.eyebrow),
    );
    expect(firstAt(series.cardText)).toBeGreaterThanOrEqual(
      firstAt(series.heading),
    );
    expect(firstAt(series.cardText)).toBeGreaterThan(firstAt(series.heading));

    await settleAt(page, lm.start + 0.85 * BASE_PIN_VH * lm.vh);
    for (const key of Object.keys(series)) {
      const last = series[key][series[key].length - 1];
      expect(last).toBeGreaterThan(0.85);
    }
    const aria = await page.evaluate(() => {
      const h = document.querySelector("[data-proof-heading]") as HTMLElement;
      return { label: h.getAttribute("aria-label"), text: h.textContent };
    });
    expect(aria.label).toBe(aria.text);
    expect(await unitAvg(await unitStates(page, "[data-proof-heading]"))).toBeGreaterThan(0.99);
  });

  test("problem reveal through the hand-off: order, monotonic, complete, reverse matches", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    const fractions = [0, 0.2, 0.4, 0.6, 0.8, 1];
    const grab = async () => ({
      eyebrow: unitAvg(
        await unitStates(page, "[data-section='problem'] [data-ix='eyebrow']"),
      ),
      heading: unitAvg(await unitStates(page, "[data-section='problem'] h2")),
      lead: unitAvg(
        await unitStates(page, "[data-section='problem'] [data-ix='lead']"),
      ),
      cardBody: unitAvg(
        await unitStates(
          page,
          "[data-section='problem'] [data-ix='large']:first-of-type p",
        ),
      ),
    });
    const down: Awaited<ReturnType<typeof grab>>[] = [];
    for (const f of fractions) {
      await settleAt(page, lm.handoffStart + f * HANDOFF_VH * lm.vh);
      down.push(await grab());
    }
    for (const key of ["eyebrow", "heading", "lead", "cardBody"] as const) {
      for (let i = 1; i < down.length; i++) {
        expect(down[i][key]).toBeGreaterThanOrEqual(down[i - 1][key] - 0.03);
      }
    }
    const firstAt = (key: "eyebrow" | "heading" | "lead" | "cardBody") =>
      down.findIndex((d) => d[key] > 0.05);
    expect(firstAt("eyebrow")).toBeGreaterThanOrEqual(0);
    expect(firstAt("heading")).toBeGreaterThanOrEqual(firstAt("eyebrow"));
    expect(firstAt("lead")).toBeGreaterThanOrEqual(firstAt("heading"));
    expect(firstAt("cardBody")).toBeGreaterThanOrEqual(firstAt("lead"));

    await settleAt(page, lm.introHold);
    const done = await grab();
    expect(done.eyebrow).toBeGreaterThan(0.99);
    expect(done.heading).toBeGreaterThan(0.99);
    expect(done.lead).toBeGreaterThan(0.99);
    expect(done.cardBody).toBeGreaterThan(0.99);

    // Reverse to the 40% point: values match the way down.
    await settleAt(page, lm.handoffStart + 0.4 * HANDOFF_VH * lm.vh);
    let up = await grab();
    for (let i = 0; i < 30; i++) {
      await page.waitForTimeout(200);
      const next = await grab();
      const stable = Math.abs(next.heading - up.heading) <= 0.002;
      up = next;
      if (stable) break;
    }
    const midDown = down[2];
    expect(Math.abs(up.heading - midDown.heading)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(up.lead - midDown.lead)).toBeLessThanOrEqual(0.05);
  });

  test("resize 1900 -> 1280: lines re-split, no clipped words at completed holds", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    let lm = await landmarks(page);
    await settleAt(page, lm.introHold);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(2500);
    lm = await landmarks(page);
    await settleAt(page, lm.introHold);
    const clipped = await page.evaluate(() => {
      let bad = 0;
      const check = (root: Element | null) => {
        if (!root) return;
        root.querySelectorAll(":scope > div").forEach((mask) => {
          const unit = mask.firstElementChild;
          if (!unit) return;
          const mr = mask.getBoundingClientRect();
          const ur = unit.getBoundingClientRect();
          if (
            ur.left < mr.left - 1.5 ||
            ur.right > mr.right + 1.5 ||
            ur.top < mr.top - 1.5 ||
            ur.bottom > mr.bottom + 1.5
          ) {
            bad++;
          }
        });
      };
      // Only the visible, completed Problem units are checked:
      // proof words are intentionally translated out of their
      // masks at this hold.
      check(document.querySelector("[data-section='problem'] h2"));
      check(document.querySelector('[data-section="problem"] [data-ix="lead"]'));
      return bad;
    });
    expect(clipped).toBe(0);
    const s = await problemState(page);
    expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);
  });

  test("no layout shift during the hand-off reveal (CLS ~ 0)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    await settleAt(page, lm.start + 0.85 * BASE_PIN_VH * lm.vh);
    await page.evaluate(() => {
      const w = window as unknown as { __cls: number };
      w.__cls = 0;
      const po = new PerformanceObserver((list) => {
        for (const e of list.getEntries() as PerformanceEntry[]) {
          const ls = e as PerformanceEntry & {
            value: number;
            hadRecentInput: boolean;
          };
          if (!ls.hadRecentInput) w.__cls += ls.value;
        }
      });
      po.observe({ type: "layout-shift", buffered: false });
    });
    for (let f = 0; f <= 1.0001; f += 0.1) {
      await settleAt(page, lm.handoffStart + f * HANDOFF_VH * lm.vh);
    }
    const cls = await page.evaluate(
      () => (window as unknown as { __cls: number }).__cls,
    );
    expect(cls).toBeLessThanOrEqual(0.01);
  });
});

test("fallbacks: reduced motion and JS-disabled show final unsplit text", async ({
  browser,
}) => {
  test.setTimeout(180000);
  // Reduced motion: staged build does not run.
  const rmCtx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    reducedMotion: "reduce",
  });
  const rm = await rmCtx.newPage();
  await rm.goto("/", { waitUntil: "load" });
  await rm.waitForTimeout(1500);
  const rmInfo = await rm.evaluate(() => {
    const h = document.querySelector("[data-section='problem'] h2") as HTMLElement;
    const lead = document.querySelector(
      '[data-section="problem"] [data-ix="lead"]',
    ) as HTMLElement;
    return {
      staged: document
        .querySelector("[data-hero-stage]")
        ?.classList.contains("is-staged"),
      h2Opacity: Number(getComputedStyle(h).opacity),
      leadOpacity: Number(getComputedStyle(lead).opacity),
      h2ChildDivs: h.querySelectorAll(":scope > div").length,
    };
  });
  expect(rmInfo.staged).toBe(false);
  expect(rmInfo.h2Opacity).toBe(1);
  expect(rmInfo.leadOpacity).toBe(1);
  expect(rmInfo.h2ChildDivs).toBe(0);
  await rmCtx.close();

  // JS disabled: all text visible and unsplit.
  const noCtx = await browser.newContext({
    viewport: { width: 1900, height: 970 },
    javaScriptEnabled: false,
  });
  const no = await noCtx.newPage();
  await no.goto("/", { waitUntil: "load" });
  await no.waitForTimeout(800);
  const noInfo = await no.evaluate(() => {
    const h = document.querySelector("[data-proof-heading]") as HTMLElement;
    const p = document.querySelector(
      '[data-section="problem"] [data-ix="lead"]',
    ) as HTMLElement;
    return {
      proofOpacity: Number(getComputedStyle(h).opacity),
      leadOpacity: Number(getComputedStyle(p).opacity),
      proofChildDivs: h.querySelectorAll(":scope > div").length,
      leadChildDivs: p.querySelectorAll(":scope > div").length,
      text: h.textContent,
    };
  });
  expect(noInfo.proofOpacity).toBe(1);
  expect(noInfo.leadOpacity).toBe(1);
  expect(noInfo.proofChildDivs).toBe(0);
  expect(noInfo.leadChildDivs).toBe(0);
  expect(noInfo.text).toContain("Built by specialists");
  await noCtx.close();
});

test("390px fallback: no staging, cards in flow and visible", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  await page.goto("/", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const info = await page.evaluate(() => {
    const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
    const problem = document.querySelector(
      "[data-section='problem']",
    ) as HTMLElement;
    const cards = [...problem.querySelectorAll("[data-ix='large']")].map(
      (el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        position: getComputedStyle(el).position,
      }),
    );
    return {
      staged: stage.classList.contains("is-staged"),
      bgLayer: document.querySelector(".section-bg-layer") !== null,
      problemPinned: problem.parentElement?.classList.contains("pin-spacer"),
      cards,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
  expect(info.staged).toBe(false);
  expect(info.bgLayer).toBe(false);
  expect(info.problemPinned).toBe(false);
  expect(info.cards).toHaveLength(4);
  for (const c of info.cards) expect(c.opacity).toBe(1);
  expect(info.scrollWidth).toBeLessThanOrEqual(info.innerWidth + 1);
  await ctx.close();
});
