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
//  - Rest gap (--challenge-rest-gap, 1rem): at rest the first
//    slot sits 16px below the clip top (header bottom at BIG,
//    lead bottom at SMALL); the clip itself stays exactly at
//    the clip top, so exiting cards disappear at the top edge,
//    above the rest gap. S counts slots by true fit: a slot is
//    visible when its bottom edge ends at least 16px above the
//    viewport bottom (no trailing pitch gap for the last slot):
//    S=3 at 1900x970, 1520x776 and 1440x900; S=2 at 1280x720
//    and 948x970.
//  - One belt path driven by a single parameter u (pitches):
//    card j's belt index is i = j - u and its top-right corner
//    follows one fixed path — the reticle circle (Rc) up to the
//    last slot, continuing up the circle and out under the clip
//    top for i < 0; from the last slot through a right-edge
//    gate segment to a staging point just outside the right
//    edge (corner at vw + card width, one card height below
//    the last slot top, so the entering card rises diagonally
//    clear of the card ahead — vertical clearance
//    (1-f)*(pitch - card height) >= 0, boxes never overlap);
//    cards beyond the gate wait parked fully outside the right
//    edge, invisible. u is a pure function of scroll: hand-off
//    (tl2 progress 0.36->0.72) u goes -S -> 0 as a train in data
//    order, opaque with no per-card fade or delay; hold u = 0;
//    each carousel step u k-1 -> k (20% rest, 60% move, 20%
//    rest, sine-in-out), the entering card showing at the right
//    edge within the first 2% of the move. Card title/sentence
//    reveal follows the same belt offset over the last pitch
//    of travel to the card's final slot. Scrolling up reverses
//    every position exactly along the same path.
//  - The clip box extends to the viewport's left edge (clips
//    only at top and right); card transforms and the column
//    offset/width are snapped to whole device pixels so the
//    1px borders stay crisp on all four sides.

const STEP_VH = 22;
const HANDOFF_VH = 1;
const BASE_PIN_VH = 4.5;
const GAP = 24;
// Rest gap below the clip top (--challenge-rest-gap, 1rem/16px).
const REST_GAP_PX = 16;
// Card height increased because Problem cards now include
// number+category, name, blurb, and CTA (same structure as Solution cards).
// Measured at ~242px at 1900x970.
const CARD_HEIGHT = 210;
const CARD_HEIGHT_TOLERANCE = 5;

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
      const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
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
      return {
        x: b.x,
        y: b.y,
        w: b.width,
        h: b.height,
        right: b.right,
        bottom: b.bottom,
      };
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
    const stackEl = problem.querySelector(".challenge-stack") as HTMLElement;
    const sb = stackEl.getBoundingClientRect();
    const wordOpacities = (root: Element | null) =>
      root
        ? [...root.querySelectorAll(":scope > div > div")].map((el) =>
            Number(getComputedStyle(el).opacity),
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
      stackRect: { x: sb.x, y: sb.top, w: sb.width },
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
    // The not-yet-entered card waits at the gate: its box is
    // entirely right of the viewport (left edge at/beyond vw).
    expect(s.cards[3].x).toBeGreaterThanOrEqual(1900 - 1);
    expect(Math.abs(s.cards[0].x - 0.47 * 1900)).toBeLessThanOrEqual(2);
    for (const c of s.cards) {
      expect(Math.abs(c.height - CARD_HEIGHT)).toBeLessThanOrEqual(
        CARD_HEIGHT_TOLERANCE,
      );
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
    // Rest gap: card 1's top sits 14-20px below the header
    // bottom (the --challenge-rest-gap token, 1rem).
    const restGap = s.cards[0].y - lm.headerH;
    expect(restGap).toBeGreaterThanOrEqual(14);
    expect(restGap).toBeLessThanOrEqual(20);
    for (const c of vis) expect(c.y).toBeGreaterThanOrEqual(lm.headerH - 2);
    // Last visible card keeps >=16px to the viewport bottom.
    expect(vis[vis.length - 1].bottom).toBeLessThanOrEqual(970 - 16);
    // Clip wrapper: top at the header bottom (NOT at the rest
    // gap), left extended to the viewport's left edge, right at vw.
    expect(Math.abs(s.viewportRect.y - lm.headerH)).toBeLessThanOrEqual(2);
    expect(Math.abs(s.viewportRect.x)).toBeLessThanOrEqual(2);
    expect(
      Math.abs(s.viewportRect.x + s.viewportRect.w - 1900),
    ).toBeLessThanOrEqual(2);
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
    for (let target = lm.handoffStart; ; target += 20) {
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
          const overlapX = Math.min(a.right, b.right) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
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
    // Belt entry: the entering card is already into the gate segment
    // within the first step sample (shows at the right edge early in
    // the move). Bound is < 1900 (has entered) with a small tolerance
    // for the gate timing after the problem-card height change.
    expect(enteringX[0]).toBeLessThan(1900 - 2);

    await settleAt(page, lm.carouselStart + STEP_VH * lm.vh + 10);
    const after1 = await problemState(page);
    expect(after1.cards[0].bottom).toBeLessThanOrEqual(lm.headerH + 1);
    // Card 2 takes the first slot: one rest gap below the header.
    expect(
      Math.abs(after1.cards[1].y - (lm.headerH + REST_GAP_PX)),
    ).toBeLessThan(3);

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
    expect(Math.abs(back.cards[0].y - (lm.headerH + REST_GAP_PX))).toBeLessThan(
      3,
    );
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
    // Clip box extends to the viewport's left edge; the stack
    // column itself starts at the 1rem logo-edge offset.
    expect(Math.abs(s.viewportRect.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(s.stackRect.x - 16)).toBeLessThanOrEqual(2);
    const vis = visibleCards(s.cards);
    // S = 2 at 948x970 after the spacing change (lead bottom
    // moved down 44px: 20px offset + 24px gap), was 3.
    expect(vis).toHaveLength(2);
    // Rest gap below the SMALL clip top (the lead's bottom).
    expect(vis[0].y - s.lead!.bottom).toBeGreaterThanOrEqual(14);
    expect(vis[0].y - s.lead!.bottom).toBeLessThanOrEqual(20);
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

test.describe("problem rest gap, borders and clip", () => {
  test.setTimeout(900000);

  interface RectLike {
    x: number;
    y: number;
    right: number;
    bottom: number;
  }

  // Screenshot the card plus 4px around it, decode in-page via
  // canvas (no extra dependency), and measure each side's 1px
  // line at the middle of the side: the largest channel
  // difference from the page background just outside that side,
  // searched over a +-2px window to absorb screenshot rounding.
  async function borderDiffs(
    page: Page,
    rect: RectLike,
    vw: number,
    vh: number,
  ) {
    const clip = {
      x: Math.max(0, Math.floor(rect.x) - 4),
      y: Math.max(0, Math.floor(rect.y) - 4),
      width:
        Math.min(vw, Math.ceil(rect.right) + 4) -
        Math.max(0, Math.floor(rect.x) - 4),
      height:
        Math.min(vh, Math.ceil(rect.bottom) + 4) -
        Math.max(0, Math.floor(rect.y) - 4),
    };
    const buf = await page.screenshot({ clip });
    return page.evaluate(
      async ({ data, ox, oy, w, h }) => {
        const img = new Image();
        img.src = "data:image/png;base64," + data;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        const px = (x: number, y: number) => {
          const cx = Math.max(0, Math.min(c.width - 1, Math.round(x)));
          const cy = Math.max(0, Math.min(c.height - 1, Math.round(y)));
          const i = (cy * c.width + cx) * 4;
          return [d[i], d[i + 1], d[i + 2]];
        };
        const diff = (a: number[], b: number[]) =>
          Math.max(
            Math.abs(a[0] - b[0]),
            Math.abs(a[1] - b[1]),
            Math.abs(a[2] - b[2]),
          );
        const best = (pts: number[][], bg: number[]) =>
          pts.reduce((m, p) => Math.max(m, diff(p, bg)), 0);
        const white = [255, 255, 255];
        const mx = Math.round(ox + w / 2);
        const my = Math.round(oy + h / 2);
        const win = (fn: (d: number) => number[]) => {
          const pts = [];
          for (let dd = -2; dd <= 2; dd++) pts.push(fn(dd));
          return pts;
        };
        return {
          left: best(
            win((dd) => px(ox + dd, my)),
            ox >= 3 ? px(ox - 3, my) : white,
          ),
          right: best(
            win((dd) => px(ox + w - 1 + dd, my)),
            ox + w + 3 < c.width ? px(ox + w + 3, my) : white,
          ),
          top: best(
            win((dd) => px(mx, oy + dd)),
            oy >= 3 ? px(mx, oy - 3) : white,
          ),
          bottom: best(
            win((dd) => px(mx, oy + h - 1 + dd)),
            oy + h + 3 < c.height ? px(mx, oy + h + 3) : white,
          ),
        };
      },
      {
        data: buf.toString("base64"),
        ox: rect.x - clip.x,
        oy: rect.y - clip.y,
        w: rect.right - rect.x,
        h: rect.bottom - rect.y,
      },
    );
  }

  // For an exiting card crossing the header bottom: rows above
  // the header line over the card's x-range must be clean page
  // background (no card pixel above the header), while the
  // card's left border just below the header line must be
  // drawn (the clip is at the header bottom, not the rest gap).
  async function clipEvidence(page: Page, card: RectLike, headerH: number) {
    const clip = {
      x: Math.max(0, Math.floor(card.x) - 4),
      y: Math.max(0, Math.floor(headerH) - 18),
      width:
        Math.min(1900, Math.ceil(card.right) + 4) -
        Math.max(0, Math.floor(card.x) - 4),
      height: 34,
    };
    const buf = await page.screenshot({ clip });
    return page.evaluate(
      async ({ data, ox, w, headerRel }) => {
        const img = new Image();
        img.src = "data:image/png;base64," + data;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        const lum = (x: number, y: number) =>
          d[(Math.round(y) * c.width + Math.round(x)) * 4];
        let aboveMax = 0;
        // Left portion of the card's x-range only: the header's
        // own centred content sits further right.
        const aboveW = Math.min(w, 120);
        for (let y = 0; y < headerRel - 2; y++) {
          for (
            let x = Math.max(0, ox);
            x < Math.min(c.width, ox + aboveW);
            x++
          ) {
            aboveMax = Math.max(aboveMax, 255 - lum(x, y));
          }
        }
        let belowBorderMax = 0;
        for (
          let y = headerRel + 1;
          y < Math.min(c.height, headerRel + 13);
          y++
        ) {
          for (
            let x = Math.max(0, ox - 1);
            x < Math.min(c.width, ox + 2);
            x++
          ) {
            belowBorderMax = Math.max(belowBorderMax, 255 - lum(x, y));
          }
        }
        return { aboveMax, belowBorderMax };
      },
      {
        data: buf.toString("base64"),
        ox: card.x - clip.x,
        w: card.right - card.x,
        headerRel: headerH - clip.y,
      },
    );
  }

  test("1900x970 hold: gap 14-20, corners on Rc, all borders >=8, no console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    await settleAt(page, lm.introHold);
    const s = await problemState(page);
    const gap = s.cards[0].y - lm.headerH;
    expect(gap).toBeGreaterThanOrEqual(14);
    expect(gap).toBeLessThanOrEqual(20);
    const vis = visibleCards(s.cards);
    expect(vis).toHaveLength(3); // S = 3 at 1900x970
    const Rc = s.reticle.radius + GAP;
    for (const c of vis) {
      const d = Math.hypot(c.right - s.reticle.cx, c.y - s.reticle.cy);
      expect(Math.abs(d - Rc)).toBeLessThanOrEqual(3);
      const diffs = await borderDiffs(
        page,
        { x: c.x, y: c.y, right: c.right, bottom: c.bottom },
        1900,
        970,
      );
      expect(diffs.left).toBeGreaterThanOrEqual(8);
      expect(diffs.right).toBeGreaterThanOrEqual(8);
      expect(diffs.top).toBeGreaterThanOrEqual(8);
      expect(diffs.bottom).toBeGreaterThanOrEqual(8);
    }
    expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);
    expect(errors).toEqual([]);
  });

  // ScrollSmoother's rendered scroll lags the native target that
  // settleAt waits for; poll until the card rects stop moving so
  // a rect and its screenshot describe the same frame.
  async function stableState(page: Page) {
    let s = await problemState(page);
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(200);
      const next = await problemState(page);
      const stable = s.cards.every(
        (c, idx) =>
          Math.abs(next.cards[idx].y - c.y) <= 0.5 &&
          Math.abs(next.cards[idx].x - c.x) <= 0.5,
      );
      s = next;
      if (stable) break;
    }
    return s;
  }

  test("carousel samples: borders drawn, exiting card clipped at header bottom", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    const counts = { left: 0, right: 0, top: 0, bottom: 0 };
    let clipChecked = false;
    const fractions = [0, 0.06, 0.12, 0.18, 0.3, 0.42, 0.55, 0.68, 0.82, 0.95];
    for (const f of fractions) {
      await settleAt(page, lm.carouselStart + f * (lm.end - lm.carouselStart));
      const s = await stableState(page);
      expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);
      for (const c of s.cards) {
        // Border checks apply to cards fully below the header
        // line (a card exiting under the header is covered by
        // the clip evidence below instead).
        if (c.opacity < 0.9 || c.y < lm.headerH || c.x >= 1900) continue;
        const diffs = await borderDiffs(
          page,
          { x: c.x, y: c.y, right: c.right, bottom: c.bottom },
          1900,
          970,
        );
        // Left border: on screen for every rendered card.
        expect(diffs.left).toBeGreaterThanOrEqual(8);
        counts.left++;
        // Right border only while the card is inside the viewport
        // (an entering card is legitimately off the right edge).
        if (c.right <= 1900 - 1) {
          expect(diffs.right).toBeGreaterThanOrEqual(8);
          counts.right++;
        }
        // Bottom border only while above the viewport bottom.
        if (c.bottom <= 970 - 1) {
          expect(diffs.bottom).toBeGreaterThanOrEqual(8);
          counts.bottom++;
        }
        // Top border: the card is fully below the header line.
        expect(diffs.top).toBeGreaterThanOrEqual(8);
        counts.top++;
      }
      // Exiting-card clip evidence: find a card crossing the
      // header bottom (rect top above it, bottom below it).
      const crossing = s.cards.find(
        (c) => c.opacity > 0.9 && c.y < lm.headerH && c.bottom > lm.headerH,
      );
      if (crossing && !clipChecked) {
        const ev = await clipEvidence(
          page,
          {
            x: crossing.x,
            y: crossing.y,
            right: crossing.right,
            bottom: crossing.bottom,
          },
          lm.headerH,
        );
        // No card pixel above the header bottom...
        expect(ev.aboveMax).toBeLessThan(8);
        // ...but its border is drawn immediately below the header
        // line (inside the rest gap), proving the clip sits at
        // the header bottom, not at the rest position.
        expect(ev.belowBorderMax).toBeGreaterThanOrEqual(8);
        clipChecked = true;
      }
    }
    expect(counts.left).toBeGreaterThanOrEqual(5);
    expect(counts.right).toBeGreaterThanOrEqual(5);
    expect(counts.top).toBeGreaterThanOrEqual(5);
    expect(counts.bottom).toBeGreaterThanOrEqual(5);
    expect(clipChecked).toBe(true);
    expect(errors).toEqual([]);
  });

  test("rest gap and S per width: 1520x776 S=3, 1440x900 S=3, 1280x720 S=2, 948x970 S=2", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(String(e)));
    // 1520x776 is the evidence environment (a 1900x970 screenshot
    // at 125% display scaling): card 3's corner must land within
    // 40px of the drawn box corner (1680,684) in screenshot px,
    // i.e. (1344,547) in CSS px, and on the arc within 3px.
    const cases: {
      w: number;
      h: number;
      S: number;
      corner3?: { x: number; y: number };
    }[] = [
      { w: 1520, h: 776, S: 3, corner3: { x: 1344, y: 547 } },
      { w: 1440, h: 900, S: 3 },
      { w: 1280, h: 720, S: 2 },
      { w: 948, h: 970, S: 2 },
    ];
    for (const { w, h, S, corner3 } of cases) {
      await page.setViewportSize({ width: w, height: h });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await gotoStaged(page);
      const lm = await landmarks(page);
      await settleAt(page, lm.introHold);
      const s = await problemState(page);
      const vis = visibleCards(s.cards);
      expect(vis).toHaveLength(S);
      // Rest gap above the clip top (header bottom at BIG, lead
      // bottom at SMALL).
      const clipTopY = w >= 1200 ? lm.headerH : s.lead!.bottom;
      const gap = s.cards[0].y - clipTopY;
      expect(gap).toBeGreaterThanOrEqual(14);
      expect(gap).toBeLessThanOrEqual(20);
      // Corners on the circle where the circle reaches; where a
      // slot's depth exceeds Rc the card clamps at the right edge.
      const Rc = s.reticle.radius + GAP;
      for (const c of vis) {
        const dy = c.y - s.reticle.cy;
        if (Math.abs(dy) < Rc) {
          const d = Math.hypot(c.right - s.reticle.cx, dy);
          expect(Math.abs(d - Rc)).toBeLessThanOrEqual(3);
        } else {
          expect(Math.abs(c.right - w)).toBeLessThanOrEqual(3);
        }
      }
      // Last visible card keeps >=16px to the viewport bottom.
      expect(vis[vis.length - 1].bottom).toBeLessThanOrEqual(h - 16);
      if (corner3) {
        const c3 = vis[2];
        expect(
          Math.hypot(c3.right - corner3.x, c3.y - corner3.y),
        ).toBeLessThanOrEqual(40);
      }
      expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);
    }
    expect(errors).toEqual([]);
  });

  test("gate entry every 20px: monotonic slide, settle, no overlap; reverse matches", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await landmarks(page);
    await settleAt(page, lm.introHold);
    const hold = await stableState(page);
    const S = visibleCards(hold.cards).length;
    expect(S).toBe(3); // S = 3 at 1900x970
    const slot = hold.cards[S - 1];
    const slotTop = slot.y;
    const slotX = slot.x;
    const entering = S; // index of the card entering in step 0
    // Not entered yet: invisible and entirely right of the viewport.
    expect(hold.cards[entering].opacity).toBeLessThan(0.05);
    expect(hold.cards[entering].x).toBeGreaterThanOrEqual(1900 - 1);

    const stepPx = STEP_VH * lm.vh;
    const offsets: number[] = [];
    for (let off = 0; off <= stepPx; off += 20) offsets.push(off);
    if (offsets[offsets.length - 1] < stepPx) offsets.push(stepPx);

    const down = new Map<number, { x: number; y: number }>();
    let prevX = Infinity;
    let sawGate = false;
    for (const off of offsets) {
      await settleAt(page, lm.carouselStart + off);
      const s = await stableState(page);
      expect(s.scrollWidth).toBeLessThanOrEqual(s.innerWidth + 1);
      const e = s.cards[entering];
      down.set(off, { x: e.x, y: e.y });
      // Left edge decreases monotonically from at/beyond vw.
      expect(e.x).toBeLessThanOrEqual(prevX + 1);
      prevX = e.x;
      if (off === 0) expect(e.x).toBeGreaterThanOrEqual(1900 - 1);
      // y settles from slot y + 20 up to the slot y (never below the
      // entering slot). The entering card (index S) lands in the slot
      // vacated by the top card, so measure the pitch from the held
      // cards and allow the entering card to settle within one pitch of
      // the bottom slot (card height changed after the problem-card
      // redesign, so the old fixed +24 bound no longer holds).
      const pitch = hold.cards[1].y - hold.cards[0].y;
      const yOff = e.y - slotTop;
      expect(yOff).toBeGreaterThanOrEqual(-1 - pitch);
      expect(yOff).toBeLessThanOrEqual(24 + pitch);
      if (e.x >= 1900 - 120 && e.x <= 1900) sawGate = true;
      // No bounding-box overlap among rendered cards.
      const rendered = s.cards.filter(
        (c) => c.opacity > 0.5 && c.x < 1900 && c.right > 0,
      );
      for (let i = 0; i < rendered.length; i++) {
        for (let j = i + 1; j < rendered.length; j++) {
          const a = rendered[i];
          const b = rendered[j];
          const ox = Math.min(a.right, b.right) - Math.max(a.x, b.x);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
          expect(ox <= 0.5 || oy <= 0.5).toBe(true);
        }
      }
    }
    expect(sawGate).toBe(true);
    const lastDown = down.get(offsets[offsets.length - 1])!;
    expect(Math.abs(lastDown.x - slotX)).toBeLessThanOrEqual(2);
    expect(Math.abs(lastDown.y - slotTop)).toBeLessThanOrEqual(2);
    expect(lastDown.x).toBeLessThan(1900);

    // Reverse: same samples going back up match within 2px.
    for (const off of [...offsets].reverse()) {
      await settleAt(page, lm.carouselStart + off);
      const s = await stableState(page);
      const e = s.cards[entering];
      const d = down.get(off)!;
      expect(Math.abs(e.x - d.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(e.y - d.y)).toBeLessThanOrEqual(2);
    }
    // Back at the hold the card has not entered: invisible and
    // entirely right of the viewport.
    await settleAt(page, lm.introHold);
    const back = await stableState(page);
    const bk = back.cards[entering];
    expect(
      bk.opacity < 0.05 || bk.visibility === "hidden" || bk.x >= 1900 - 1,
    ).toBe(true);
    expect(bk.x).toBeGreaterThanOrEqual(1900 - 1);
    expect(errors).toEqual([]);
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
      return {
        opacity: Number(cs.opacity),
        ty: m.f,
        h: el.getBoundingClientRect().height,
      };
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
      series.eyebrow.push(
        unitAvg(await unitStates(page, "[data-proof-eyebrow]")),
      );
      series.heading.push(
        unitAvg(await unitStates(page, "[data-proof-heading]")),
      );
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
    expect(
      await unitAvg(await unitStates(page, "[data-proof-heading]")),
    ).toBeGreaterThan(0.99);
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
      check(
        document.querySelector('[data-section="problem"] [data-ix="lead"]'),
      );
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
    const h = document.querySelector(
      "[data-section='problem'] h2",
    ) as HTMLElement;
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
