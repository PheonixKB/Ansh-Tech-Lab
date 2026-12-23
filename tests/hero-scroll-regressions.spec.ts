import { test, expect, type Page } from "@playwright/test";

// Regression suite for the Home hero -> proof -> problem scroll
// transition faults seen in the 1902x970 screen recording:
// reload showing a half-built proof frame, reverse-scroll leaks,
// HOLD A offset by the header height, and header flicker.

const sizes = [
  { width: 1902, height: 970 },
  { width: 1280, height: 720 },
];

interface StateSample {
  scrollY: number;
  staged: boolean;
  headerOpacity: number;
  headerTopmost: boolean;
  heroHeadingOpacity: number;
  heroHeadingVisibility: string;
  heroLeadOpacity: number;
  heroButtonsOpacity: number;
  proofEyebrowOpacity: number;
  proofEyebrowVisibility: string;
  proofWordsMaxOpacity: number;
  proofWordsMinOpacity: number;
  proofCardsMaxOpacity: number;
  proofBgOpacity: number;
  proofBgDisplay: string;
  problemEyebrowOpacity: number;
  problemLeadOpacity: number;
  problemWordsMinOpacity: number;
  reticleCx: number;
  reticleCy: number;
  reticleScale: number;
  scrollWidth: number;
  innerWidth: number;
}

async function sample(page: Page): Promise<StateSample> {
  return page.evaluate(() => {
    const q = (sel: string) => document.querySelector(sel);
    const opacity = (el: Element | null | undefined) =>
      el ? Number.parseFloat(getComputedStyle(el).opacity) : -1;
    const visibility = (el: Element | null | undefined) =>
      el ? getComputedStyle(el).visibility : "missing";
    const hero = q("[data-section='hero']");
    const heading = hero?.querySelector("[data-ix='heading']");
    const lead = hero?.querySelector("[data-ix='lead']");
    const buttonsContainer =
      hero?.querySelector<HTMLElement>("a.btn-primary")?.parentElement ?? null;
    const proofHeading = q("[data-proof-heading]");
    const words = proofHeading
      ? [...proofHeading.querySelectorAll(":scope > div > div")]
      : [];
    const wordOpacities = (
      words.length ? words : proofHeading ? [proofHeading] : []
    ).map((el) => Number.parseFloat(getComputedStyle(el).opacity));
    const cards = [...document.querySelectorAll("[data-proof-card]")].map(
      (el) => Number.parseFloat(getComputedStyle(el).opacity),
    );
    const problem = q("[data-section='problem']");
    const problemHeading = problem?.querySelector("h2");
    const problemWords = problemHeading
      ? [...problemHeading.querySelectorAll(":scope > div > div")]
      : [];
    const problemWordOpacities = (
      problemWords.length
        ? problemWords
        : problemHeading
          ? [problemHeading]
          : []
    ).map((el) => Number.parseFloat(getComputedStyle(el).opacity));
    const scope = q(".scope");
    const scopeRect = scope?.getBoundingClientRect();
    const header = q("header");
    const topEl = document.elementFromPoint(window.innerWidth / 2, 10);
    const proofBg = q(".section-bg-layer__tone--alt") ?? q("[data-proof-bg]");
    return {
      scrollY: Math.round(window.scrollY),
      staged: q("[data-hero-stage]")?.classList.contains("is-staged") ?? false,
      headerOpacity: opacity(header),
      headerTopmost: header
        ? header.contains(topEl) || topEl === header
        : false,
      heroHeadingOpacity: opacity(heading),
      heroHeadingVisibility: visibility(heading),
      heroLeadOpacity: opacity(lead),
      heroButtonsOpacity: opacity(buttonsContainer),
      proofEyebrowOpacity: opacity(q("[data-proof-eyebrow]")),
      proofEyebrowVisibility: visibility(q("[data-proof-eyebrow]")),
      proofWordsMaxOpacity: wordOpacities.length
        ? Math.max(...wordOpacities)
        : -1,
      proofWordsMinOpacity: wordOpacities.length
        ? Math.min(...wordOpacities)
        : -1,
      proofCardsMaxOpacity: Math.max(...cards, -1),
      proofBgOpacity: opacity(proofBg),
      proofBgDisplay: proofBg ? getComputedStyle(proofBg).display : "missing",
      problemEyebrowOpacity: opacity(
        problem?.querySelector("[data-ix='eyebrow']"),
      ),
      problemLeadOpacity: opacity(problem?.querySelector("[data-ix='lead']")),
      problemWordsMinOpacity: problemWordOpacities.length
        ? Math.min(...problemWordOpacities)
        : -1,
      reticleCx: scopeRect ? scopeRect.left + scopeRect.width / 2 : -1,
      reticleCy: scopeRect ? scopeRect.top + scopeRect.height / 2 : -1,
      reticleScale: scopeRect ? scopeRect.width / 620 : -1,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
}

async function waitStaged(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          document
            .querySelector("[data-hero-stage]")
            ?.classList.contains("is-staged"),
        ),
      { timeout: 15000 },
    )
    .toBe(true);
}

// Scroll to an absolute position and sample its settled state.
// The staged transition snaps to its labels when scrolling stops
// for ~250ms, so while settling we nudge the scroll position by
// 1px every 60ms: that keeps resetting the snap timer without
// moving the sampled progress by more than 1px. If the snap
// still won the race (actual position drifted), retry.
async function settleAt(page: Page, y: number): Promise<StateSample> {
  for (let attempt = 0; attempt < 6; attempt++) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    let previous: StateSample | null = null;
    let last: StateSample | null = null;
    let agreeStreak = 0;
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(40);
      await page.evaluate(
        (args) =>
          window.scrollTo(0, Math.max(0, args.y + (args.flip ? 1 : -1))),
        { y, flip: i % 2 === 0 },
      );
      // Let the scroll handler render this position before sampling.
      await page.waitForTimeout(80);
      const current = await sample(page);
      // Require two consecutive tight agreements: one <=1px pair
      // can pass on the smoother's exponential tail while it is
      // still drifting >1px in total (down vs up reticleCy).
      const agree =
        previous !== null &&
        Math.abs(current.heroHeadingOpacity - previous.heroHeadingOpacity) <=
          0.02 &&
        Math.abs(current.proofBgOpacity - previous.proofBgOpacity) <= 0.02 &&
        Math.abs(current.reticleCx - previous.reticleCx) <= 0.3 &&
        Math.abs(current.reticleCy - previous.reticleCy) <= 0.3;
      agreeStreak = agree ? agreeStreak + 1 : 0;
      previous = last;
      last = current;
      if (agreeStreak >= 2 && Math.abs(current.scrollY - y) <= 2) {
        // Deterministic final approach: the agreed sample may sit
        // at y-1 or y+1 depending on nudge parity, and in the
        // hand-off the reticle centre moves ~0.93px per scroll px,
        // so a 1px native difference alone breaks the 1px down/up
        // hysteresis tolerance. Approach exact y from above
        // (y+1 -> y) in both directions, then sample. Each leg is
        // 120ms, inside the ~250ms label-snap delay, and the
        // second scroll resets that timer.
        await page.evaluate((yy) => window.scrollTo(0, yy + 1), y);
        await page.waitForTimeout(120);
        await page.evaluate((yy) => window.scrollTo(0, yy), y);
        await page.waitForTimeout(120);
        const fin = await sample(page);
        if (Math.abs(fin.scrollY - y) <= 2) return fin;
        agreeStreak = 0;
      }
    }
    if (last && Math.abs(last.scrollY - y) <= 2 && attempt === 5) {
      return last;
    }
  }
  return sample(page);
}

async function pinRange(page: Page) {
  return page.evaluate(() => {
    const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
    const spacer = stage.parentElement as HTMLElement;
    return {
      start: 0,
      // Base hero -> proof travel only (4.5vh of the stage pin;
      // the pin continues with the hand-off/hold/carousel).
      distance: window.innerHeight * 4.5,
    };
  });
}

function expectHoldA(s: StateSample, reference: StateSample) {
  // settleAt() nudges by 1px to defer the label snap, so the
  // settled position can be 1px off top.
  expect(s.scrollY).toBeLessThanOrEqual(2);
  expect(s.heroHeadingOpacity).toBe(1);
  expect(s.heroHeadingVisibility).toBe("visible");
  expect(s.heroLeadOpacity).toBe(1);
  expect(s.heroButtonsOpacity).toBe(1);
  expect(s.proofEyebrowOpacity).toBe(0);
  expect(s.proofEyebrowVisibility).toBe("hidden");
  expect(s.proofWordsMaxOpacity).toBe(0);
  expect(s.proofCardsMaxOpacity).toBe(0);
  expect(s.proofBgOpacity === 0 || s.proofBgDisplay === "none").toBe(true);
  expect(Math.abs(s.reticleScale - 1)).toBeLessThanOrEqual(0.02);
  expect(Math.abs(s.reticleCx - reference.reticleCx)).toBeLessThanOrEqual(1);
  expect(Math.abs(s.reticleCy - reference.reticleCy)).toBeLessThanOrEqual(1);
  expect(s.headerOpacity).toBe(1);
  expect(s.headerTopmost).toBe(true);
}

for (const size of sizes) {
  test.describe(`Hero transition regressions at ${size.width}x${size.height}`, () => {
    test.setTimeout(300000);

    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "no-preference" });
    });

    test("(a) reload at any scroll depth starts on clean HOLD A with no flash", async ({
      page,
    }) => {
      await page.goto("/", { waitUntil: "load" });
      await waitStaged(page);
      const reference = await sample(page);
      expectHoldA(reference, reference);

      for (const y of [0, 600, 1500, 3000]) {
        await page.evaluate((yy) => window.scrollTo(0, yy), y);
        await page.waitForTimeout(300);
        await page.reload({ waitUntil: "load" });

        const samples: StateSample[] = [];
        samples.push(await sample(page));
        await page.waitForTimeout(100);
        samples.push(await sample(page));
        await page.waitForTimeout(200);
        samples.push(await sample(page));
        await page.waitForTimeout(1200);
        samples.push(await sample(page));

        for (const s of samples) {
          expectHoldA(s, reference);
        }
        // Identical at 0 / 100 / 300 / 1500 ms: no flash of another state.
        for (const s of samples.slice(1)) {
          expect(
            Math.abs(s.reticleCx - samples[0].reticleCx),
          ).toBeLessThanOrEqual(1);
          expect(
            Math.abs(s.reticleCy - samples[0].reticleCy),
          ).toBeLessThanOrEqual(1);
          expect(
            Math.abs(s.reticleScale - samples[0].reticleScale),
          ).toBeLessThanOrEqual(0.02);
          expect(s.heroHeadingOpacity).toBe(samples[0].heroHeadingOpacity);
          expect(s.proofEyebrowOpacity).toBe(samples[0].proofEyebrowOpacity);
          // Pre-build the grey layer is display:none (opacity 1);
          // staged it is opacity 0. Both are the same hidden state.
          const bgHidden = (x: StateSample) =>
            x.proofBgOpacity === 0 || x.proofBgDisplay === "none";
          expect(bgHidden(s)).toBe(bgHidden(samples[0]));
        }

        await waitStaged(page);
      }
    });

    test("(b)(c)(d)(f)(g) hysteresis, overlap, reticle sync, header, no h-scroll through pin 1", async ({
      page,
    }) => {
      await page.goto("/", { waitUntil: "load" });
      await waitStaged(page);
      const { start, distance } = await pinRange(page);
      expect(distance).toBeGreaterThan(1000);

      const steps = 51;
      const down: StateSample[] = [];
      for (let i = 0; i < steps; i++) {
        const y = start + (i / (steps - 1)) * distance;
        down.push(await settleAt(page, y));
      }

      const up: StateSample[] = [];
      for (let i = steps - 1; i >= 0; i--) {
        const y = start + (i / (steps - 1)) * distance;
        up[i] = await settleAt(page, y);
      }

      const reference = down[0];
      const cornerX = size.width;
      const cornerY = size.height;

      const checkStep = (s: StateSample) => {
        // (c) hero and proof text are never both substantially visible
        expect(s.heroHeadingOpacity > 0.3 && s.proofEyebrowOpacity > 0.3).toBe(
          false,
        );
        // (d) reticle scale and translation progress agree.
        // End scale is measured at the proof hold (last step):
        // hold size is viewport-ratio based, not a fixed 2.2.
        const endScale = down[steps - 1].reticleScale;
        const scaleProgress =
          (s.reticleScale - reference.reticleScale) /
          Math.max(0.05, endScale - reference.reticleScale);
        const chop = cornerX - reference.reticleCx;
        const transProgress =
          Math.abs(chop) > 1
            ? (s.reticleCx - reference.reticleCx) / chop
            : (s.reticleCy - reference.reticleCy) /
              (cornerY - reference.reticleCy);
        expect(Math.abs(scaleProgress - transProgress)).toBeLessThanOrEqual(
          0.05,
        );
        // (f) header stays opaque and topmost
        expect(s.headerOpacity).toBe(1);
        expect(s.headerTopmost).toBe(true);
        // (g) no horizontal scrollbar
        expect(s.scrollWidth).toBe(s.innerWidth);
      };

      down.forEach(checkStep);
      up.forEach(checkStep);

      // (b) down and up states match at the same scroll position
      const mismatches: string[] = [];
      const compare = (
        label: string,
        i: number,
        a: number,
        b: number,
        tolerance: number,
      ) => {
        if (Math.abs(a - b) > tolerance) {
          mismatches.push(
            `step ${i} ${label}: down=${a.toFixed(3)} up=${b.toFixed(3)}`,
          );
        }
      };
      for (let i = 0; i < steps; i++) {
        const d = down[i];
        const u = up[i];
        compare(
          "heroHeading",
          i,
          d.heroHeadingOpacity,
          u.heroHeadingOpacity,
          0.02,
        );
        compare(
          "proofEyebrow",
          i,
          d.proofEyebrowOpacity,
          u.proofEyebrowOpacity,
          0.02,
        );
        compare(
          "proofWordsMin",
          i,
          d.proofWordsMinOpacity,
          u.proofWordsMinOpacity,
          0.02,
        );
        compare(
          "proofCardsMax",
          i,
          d.proofCardsMaxOpacity,
          u.proofCardsMaxOpacity,
          0.02,
        );
        compare("proofBg", i, d.proofBgOpacity, u.proofBgOpacity, 0.02);
        compare("reticleScale", i, d.reticleScale, u.reticleScale, 0.02);
        compare("reticleCx", i, d.reticleCx, u.reticleCx, 1);
        compare("reticleCy", i, d.reticleCy, u.reticleCy, 1);
      }
      expect(mismatches).toEqual([]);
    });

    test("(e) HOLD A boxes equal the unstaged hero within 1px", async ({
      page,
      browser,
    }) => {
      await page.goto("/", { waitUntil: "load" });
      await waitStaged(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);

      const boxes = (p: Page) =>
        p.evaluate(() => {
          const rect = (sel: string) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { x: r.left, y: r.top, width: r.width, height: r.height };
          };
          return {
            heading: rect("[data-section='hero'] [data-ix='heading']"),
            lead: rect("[data-section='hero'] [data-ix='lead']"),
            btn1: rect("[data-section='hero'] a.btn-primary"),
            btn2: rect("[data-section='hero'] a.btn-secondary"),
            reticle: rect(".scope"),
          };
        });

      const staged = await boxes(page);
      expect(staged.heading).not.toBeNull();
      expect(staged.reticle).not.toBeNull();
      // Buttons fully inside the viewport at HOLD A
      if (staged.btn1 && staged.btn2) {
        expect(staged.btn1.y).toBeGreaterThanOrEqual(0);
        expect(staged.btn2.y + staged.btn2.height).toBeLessThanOrEqual(
          size.height,
        );
      }

      const ctx = await browser.newContext({
        viewport: size,
        reducedMotion: "no-preference",
        javaScriptEnabled: false,
      });
      const unstagedPage = await ctx.newPage();
      await unstagedPage.goto("/", { waitUntil: "load" });
      // Let webfonts settle layout before measuring (button width
      // shifts ~5px between fallback and loaded fonts).
      await unstagedPage.waitForTimeout(1500);
      const unstaged = await boxes(unstagedPage);

      for (const key of [
        "heading",
        "lead",
        "btn1",
        "btn2",
        "reticle",
      ] as const) {
        const a = staged[key];
        const b = unstaged[key];
        expect(a, key).not.toBeNull();
        expect(b, key).not.toBeNull();
        if (a && b) {
          expect(Math.abs(a.x - b.x), `${key}.x`).toBeLessThanOrEqual(1);
          expect(Math.abs(a.y - b.y), `${key}.y`).toBeLessThanOrEqual(1);
          expect(
            Math.abs(a.width - b.width),
            `${key}.width`,
          ).toBeLessThanOrEqual(1);
          expect(
            Math.abs(a.height - b.height),
            `${key}.height`,
          ).toBeLessThanOrEqual(1);
        }
      }
      await ctx.close();
    });

    test("problem hold: intro ends at opacity 1, proof hidden, returning restores HOLD A", async ({
      page,
    }) => {
      await page.goto("/", { waitUntil: "load" });
      await waitStaged(page);

      const problemRange = await page.evaluate(() => {
        const stage = document.querySelector(
          "[data-hero-stage]",
        ) as HTMLElement;
        const spacer = stage.parentElement as HTMLElement;
        return {
          start: spacer.offsetTop - 65,
          vh: window.innerHeight,
        };
      });
      // Intro hold: 5.5vh into the stage pin (4.5vh hero -> proof
      // plus the 1vh hand-off), sampled 0.85vh in, before the
      // carousel starts.
      const holdY = problemRange.start + 6.35 * problemRange.vh;
      const atHold = await settleAt(page, holdY);
      expect(atHold.problemEyebrowOpacity).toBe(1);
      expect(atHold.problemLeadOpacity).toBe(1);
      expect(atHold.problemWordsMinOpacity).toBe(1);
      expect(atHold.proofEyebrowOpacity).toBe(0);
      // The proof background fade completes at 0.72vh into pin 2,
      // just before this hold sample point.
      expect(atHold.proofBgOpacity).toBeLessThanOrEqual(0.05);

      const back = await settleAt(page, 0);
      expectHoldA(back, back);
    });
  });
}
