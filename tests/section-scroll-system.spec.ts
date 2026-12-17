import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// ---------------------------------------------------------------------
// One scroll system for every Home boundary:
//  - a fixed two-tone background layer crossfaded by opacity,
//    scrubbed over each boundary's whole travel with the reference
//    hero -> proof fade parameters (FADE_SHARE of the travel,
//    linear ease);
//  - a pinned hold at every section that fits (Solution, How it
//    works, FAQ with the tallest answer open, CTA), same hold
//    length as Problem.
//
// Landmarks are measured from pin spacers (a spacer's offsetTop in
// #smooth-content equals its ScrollTrigger start), never assumed.
// ---------------------------------------------------------------------

const FADE_SHARE = 0.35 / 0.42;
const SECTIONS = [
  "hero",
  "social-proof",
  "problem",
  "solution",
  "how-it-works",
  "partners",
  "faq",
  "cta",
] as const;
const HOLD_SECTIONS = [
  "solution",
  "how-it-works",
  "partners",
  "faq",
  "cta",
] as const;
// Measured fit (content height vs viewport-minus-header), FAQ with
// the tallest answer open: 752px worst case.
const EXPECTED_PINS: Record<string, Record<string, boolean>> = {
  "1900x970": {
    solution: true,
    "how-it-works": true,
    partners: true,
    faq: true,
    cta: true,
  },
  "1440x900": {
    solution: true,
    "how-it-works": true,
    partners: true,
    faq: true,
    cta: true,
  },
  "1280x720": {
    solution: true,
    "how-it-works": true,
    partners: true,
    faq: false,
    cta: true,
  },
  "1024x768": {
    solution: true,
    "how-it-works": true,
    partners: true,
    faq: false,
    cta: true,
  },
  "948x970": {
    solution: true,
    "how-it-works": true,
    partners: true,
    faq: true,
    cta: true,
  },
};

async function gotoStaged(page: Page) {
  await page.goto("/", { waitUntil: "load" });
  await page.waitForFunction(
    () =>
      document
        .querySelector("[data-hero-stage]")
        ?.classList.contains("is-staged") &&
      document.querySelector(".section-bg-layer"),
    null,
    { timeout: 20000 },
  );
  await page.waitForTimeout(900);
}

async function settleStable(page: Page) {
  let last = -1;
  for (let i = 0; i < 24; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (y === last) return y;
    last = y;
    await page.waitForTimeout(150);
  }
  return last;
}

async function wheelTo(page: Page, target: number, step = 250) {
  for (let i = 0; i < 500; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (Math.abs(y - target) <= 1) break;
    await page.mouse.wheel(
      0,
      Math.sign(target - y) * Math.min(step, Math.abs(target - y)),
    );
    await page.waitForTimeout(50);
  }
  await settleStable(page);
}

interface Landmarks {
  headerH: number;
  vh: number;
  docH: number;
  pins: Record<string, { pinned: boolean; start: number; end: number }>;
  boundaries: {
    name: string;
    start: number;
    end: number;
    incomingAlt: boolean;
  }[];
}

async function getLandmarks(page: Page): Promise<Landmarks> {
  return page.evaluate(() => {
    const headerH = document
      .querySelector("header")!
      .getBoundingClientRect().height;
    const vh = window.innerHeight;
    const pinOf = (sel: string) => {
      const el = document.querySelector(sel) as HTMLElement;
      const spacer = el.parentElement?.classList.contains("pin-spacer")
        ? el.parentElement
        : null;
      // GSAP pin start = spacer docTop - header height; the spacer
      // offsetTop is relative to #smooth-content at document top.
      const start = spacer
        ? spacer.offsetTop - headerH
        : el.getBoundingClientRect().top - headerH;
      return {
        pinned: !!spacer,
        start,
        end: spacer ? start + (spacer.offsetHeight - el.offsetHeight) : start,
      };
    };
    const P = {
      stage: pinOf("[data-hero-stage]"),
      problem: pinOf("[data-section='problem']"),
      solution: pinOf("[data-section='solution']"),
      how: pinOf("[data-section='how-it-works']"),
      partners: pinOf("[data-section='partners']"),
      faq: pinOf("[data-section='faq']"),
      cta: pinOf("[data-section='cta']"),
    };
    const infos: Record<
      string,
      { pin: { pinned: boolean; start: number; end: number }; toneAlt: boolean }
    > = {
      problem: { pin: P.problem, toneAlt: false },
      solution: { pin: P.solution, toneAlt: true },
      how: { pin: P.how, toneAlt: false },
      partners: { pin: P.partners, toneAlt: true },
      faq: { pin: P.faq, toneAlt: false },
      cta: { pin: P.cta, toneAlt: true },
    };
    const zoneEnd = (name: string) => infos[name].pin.end;
    const holdStart = (name: string) => infos[name].pin.start + 0.72 * vh;
    // Problem lives inside the stage pin: its zone is the stage
    // pin (hero -> proof -> hand-off -> intro hold -> carousel).
    P.problem = P.stage;
    infos.problem.pin = P.stage;
    const baseDist = 4.5 * vh;
    const handoffStart = P.stage.start + baseDist;
    const handoffEnd = handoffStart + vh;
    return {
      headerH,
      vh,
      docH: document.documentElement.scrollHeight,
      pins: P,
      boundaries: [
        {
          name: "hero->proof",
          start: P.stage.start + 0.3 * baseDist,
          end: P.stage.start + 0.72 * baseDist,
          incomingAlt: true,
        },
        {
          name: "proof->problem",
          start: handoffStart,
          end: handoffEnd,
          incomingAlt: false,
        },
        {
          name: "problem->solution",
          start: zoneEnd("problem"),
          end: holdStart("solution"),
          incomingAlt: true,
        },
        {
          name: "solution->how",
          start: zoneEnd("solution"),
          end: holdStart("how"),
          incomingAlt: false,
        },
        {
          name: "how->partners",
          start: zoneEnd("how"),
          end: holdStart("partners"),
          incomingAlt: true,
        },
        {
          name: "partners->faq",
          start: zoneEnd("partners"),
          end: holdStart("faq"),
          incomingAlt: false,
        },
        {
          name: "faq->cta",
          start: zoneEnd("faq"),
          end: holdStart("cta"),
          incomingAlt: true,
        },
      ],
    };
  });
}

const altOpacity = (page: Page) =>
  page.evaluate(() =>
    Number(
      getComputedStyle(document.querySelector(".section-bg-layer__tone--alt")!)
        .opacity,
    ),
  );

// Poll the alt tone itself until it stops moving: ScrollSmoother's
// tail can still be easing for ~60px after scrollY settles, which
// would otherwise read as a few percent of fade at the endpoints.
async function settleOpacity(page: Page) {
  let last = -1;
  for (let i = 0; i < 30; i++) {
    const op = await altOpacity(page);
    if (last >= 0 && Math.abs(op - last) < 0.001) return op;
    last = op;
    await page.waitForTimeout(200);
  }
  return last;
}

const expectedIncoming = (incomingAlt: boolean, travelFrac: number) => {
  const ramp = Math.min(1, Math.max(0, travelFrac / FADE_SHARE));
  return incomingAlt ? ramp : 1 - ramp;
};

// Median red level of a strip at the viewport's left margin,
// decoded from a clipped screenshot in-page.
async function marginLevel(page: Page): Promise<number> {
  const buf = await page.screenshot({
    clip: { x: 0, y: 200, width: 24, height: 400 },
  });
  return page.evaluate(async (b64) => {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("decode"));
      img.src = "data:image/png;base64," + b64;
    });
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const row = Math.floor(img.height / 2);
    const data = g.getImageData(0, row, img.width, 1).data;
    const reds: number[] = [];
    for (let x = 0; x < img.width; x++) reds.push(data[x * 4]);
    reds.sort((a, b) => a - b);
    return reds[Math.floor(reds.length / 2)];
  }, buf.toString("base64"));
}

for (const [w, h] of [
  [1900, 970],
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [948, 970],
] as const) {
  test.describe(`section scroll system at ${w}x${h}`, () => {
    test(`layer, transparent sections, pin fit table (${w}x${h})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await gotoStaged(page);
      const lm = await getLandmarks(page);
      const state = await page.evaluate(() => {
        const layer = document.querySelector(".section-bg-layer")!;
        const sections = [
          "hero",
          "social-proof",
          "problem",
          "solution",
          "how-it-works",
          "partners",
          "faq",
          "cta",
        ].map((n) => {
          const el = document.querySelector(`[data-section="${n}"]`)!;
          return {
            n,
            bg: getComputedStyle(el).backgroundColor,
            pinned: !!el.parentElement?.classList.contains("pin-spacer"),
          };
        });
        return {
          layerOutsideSmooth: !layer.closest("#smooth-content"),
          layerPE: getComputedStyle(layer).pointerEvents,
          layerAria: layer.getAttribute("aria-hidden"),
          footerInsideSmooth: !!document
            .querySelector("footer")
            ?.closest("#smooth-content"),
          headerOutsideSmooth: !document
            .querySelector("header")
            ?.closest("#smooth-content"),
          sections,
        };
      });
      expect(state.layerOutsideSmooth).toBe(true);
      expect(state.layerPE).toBe("none");
      expect(state.layerAria).toBe("true");
      expect(state.footerInsideSmooth).toBe(true);
      expect(state.headerOutsideSmooth).toBe(true);
      for (const s of state.sections) {
        expect(s.bg, `${s.n} background transparent in JS mode`).toBe(
          "rgba(0, 0, 0, 0)",
        );
      }
      const expected = EXPECTED_PINS[`${w}x${h}`];
      for (const name of HOLD_SECTIONS) {
        const pinned = state.sections.find((s) => s.n === name)!.pinned;
        expect(pinned, `${name} pinned=${pinned} at ${w}x${h}`).toBe(
          expected[name],
        );
        if (!pinned)
          console.log(`not pinned: ${name} does not fit at ${w}x${h}`);
      }
      console.log(`docH ${w}x${h}: ${lm.docH}`);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(w + 1);
    });
  });
}

test.describe("section scroll system behaviour at 1900x970", () => {
  test.setTimeout(1500000);

  test("every boundary: monotonic fade, reference curve, reversible", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await getLandmarks(page);

    for (const b of lm.boundaries) {
      const travel = b.end - b.start;
      const samples: { y: number; op: number }[] = [];
      await wheelTo(page, Math.round(b.start), 300);
      const startOp = await settleOpacity(page);
      samples.push({ y: Math.round(b.start), op: startOp });
      for (let y = b.start; y <= b.end + 1; y += 20) {
        const target = Math.round(Math.min(y, b.end));
        await wheelTo(page, target, 20);
        samples.push({ y: target, op: await altOpacity(page) });
      }
      const endOp = await settleOpacity(page);
      samples[samples.length - 1] = { y: Math.round(b.end), op: endOp };
      const incoming = samples.map((s) => (b.incomingAlt ? s.op : 1 - s.op));
      expect(
        samples.length,
        `${b.name} sample count >= 30`,
      ).toBeGreaterThanOrEqual(30);
      for (let i = 1; i < incoming.length; i++) {
        expect(
          incoming[i],
          `${b.name} non-decreasing at ${samples[i].y}`,
        ).toBeGreaterThanOrEqual(incoming[i - 1] - 0.002);
        expect(
          Math.abs(incoming[i] - incoming[i - 1]),
          `${b.name} no step > 0.1`,
        ).toBeLessThanOrEqual(0.1);
      }
      expect(incoming[0], `${b.name} starts at 0`).toBeLessThanOrEqual(0.02);
      expect(
        incoming[incoming.length - 1],
        `${b.name} ends at 1`,
      ).toBeGreaterThanOrEqual(0.98);
      const at = (f: number) => {
        const target = b.start + f * travel;
        let best = samples[0];
        for (const s of samples)
          if (Math.abs(s.y - target) < Math.abs(best.y - target)) best = s;
        return b.incomingAlt ? best.op : 1 - best.op;
      };
      for (const f of [0.25, 0.75]) {
        expect(
          Math.abs(at(f) - expectedIncoming(true, f)),
          `${b.name} at ${f} on reference curve`,
        ).toBeLessThanOrEqual(0.15);
      }
      // Reverse at the quarter points.
      for (const f of [0.25, 0.5, 0.75]) {
        await wheelTo(page, Math.round(b.start + f * travel), 300);
        const up = await altOpacity(page);
        const upIncoming = b.incomingAlt ? up : 1 - up;
        expect(
          Math.abs(upIncoming - at(f)),
          `${b.name} reverse at ${f}`,
        ).toBeLessThanOrEqual(0.03);
      }
      console.log(
        `${b.name}: travel=${Math.round(travel)} n=${samples.length} 25%=${at(0.25).toFixed(3)} 75%=${at(0.75).toFixed(3)}`,
      );
    }
  });

  test("proof->problem left-margin colour: many levels, no jump > 4", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await getLandmarks(page);
    const b = lm.boundaries.find((x) => x.name === "proof->problem")!;
    const levels: number[] = [];
    await wheelTo(page, Math.round(b.start), 300);
    for (let y = b.start; y <= b.end; y += 100) {
      await wheelTo(page, Math.round(y), 100);
      levels.push(await marginLevel(page));
    }
    await wheelTo(page, Math.round(b.end), 100);
    levels.push(await marginLevel(page));
    const distinct = new Set(levels);
    console.log(
      "proof->problem margin levels:",
      levels.join(","),
      "distinct:",
      distinct.size,
    );
    expect(distinct.size).toBeGreaterThanOrEqual(8);
    for (let i = 1; i < levels.length; i++) {
      expect(Math.abs(levels[i] - levels[i - 1])).toBeLessThanOrEqual(4);
    }
  });

  test("holds keep section tops fixed at the header; axe at every hold", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await getLandmarks(page);
    const holds: [string, string][] = [
      ["problem", "problem"],
      ["solution", "solution"],
      ["how", "how-it-works"],
      ["faq", "faq"],
      ["cta", "cta"],
    ];
    for (const [key, section] of holds) {
      const pin = lm.pins[key];
      for (const f of [0.1, 0.5, 0.9]) {
        await wheelTo(
          page,
          Math.round(pin.start + f * (pin.end - pin.start)),
          300,
        );
        const top = await page.evaluate(
          (n) =>
            Math.round(
              document
                .querySelector(`[data-section="${n}"]`)!
                .getBoundingClientRect().top,
            ),
          section,
        );
        expect(
          Math.abs(top - lm.headerH),
          `${section} top at ${f} of hold`,
        ).toBeLessThanOrEqual(5);
      }
      const h2Opacity = await page.evaluate((n) => {
        const h2 = document.querySelector(`[data-section="${n}"] h2`);
        return h2 ? Number(getComputedStyle(h2).opacity) : 1;
      }, section);
      expect(h2Opacity, `${section} heading visible at hold`).toBeGreaterThan(
        0.9,
      );
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(serious, `axe at ${section} hold`).toEqual([]);
    }
    // Axe mid-fade (25/50/75%) for the two centrepiece boundaries.
    // Contrast is asserted for settled text (the legibility
    // question over the blended tones); nodes whose own reveal
    // animation is mid-flight (effective opacity < 0.99) are
    // transient by design and excluded, with their count logged.
    const axeSettled = async () => {
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      const settled: typeof serious = [];
      let transient = 0;
      for (const v of serious) {
        if (v.id !== "color-contrast") {
          settled.push(v);
          continue;
        }
        const keep: typeof serious = [];
        for (const node of v.nodes) {
          const selector = node.target.join(" ");
          const eff = await page.evaluate((sel) => {
            const el = document.querySelector(sel);
            if (!el) return 1;
            let op = 1;
            let cur: Element | null = el;
            while (cur) {
              op *= Number(getComputedStyle(cur).opacity);
              cur = cur.parentElement;
            }
            return op;
          }, selector);
          if (eff >= 0.99) keep.push(v);
          else transient++;
        }
        if (keep.length) settled.push(v);
      }
      console.log(
        `axe settled: ${settled.length} violations, ${transient} transient-opacity nodes excluded`,
      );
      return settled;
    };
    for (const name of ["proof->problem", "problem->solution"]) {
      const b = lm.boundaries.find((x) => x.name === name)!;
      for (const f of [0.25, 0.5, 0.75]) {
        await wheelTo(page, Math.round(b.start + f * (b.end - b.start)), 300);
        const serious = await axeSettled();
        expect(serious, `axe at ${name} ${f}`).toEqual([]);
      }
    }
  });

  test("anchors to #how-it-works/#faq land at the hold start", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await getLandmarks(page);
    for (const [hash, key] of [
      ["#how-it-works", "how"],
      ["#faq", "faq"],
    ] as const) {
      await page.evaluate((h) => {
        const a = document.createElement("a");
        a.href = h;
        a.textContent = "go";
        a.id = "probe-anchor";
        document.body.appendChild(a);
        a.click();
      }, hash);
      await settleStable(page);
      const y = await page.evaluate(() => window.scrollY);
      const pin = lm.pins[key];
      console.log(`anchor ${hash}: y=${y} pin=[${pin.start},${pin.end}]`);
      expect(y).toBeGreaterThanOrEqual(pin.start - 5);
      expect(y).toBeLessThanOrEqual(pin.end);
      await page.evaluate(() =>
        document.querySelector("#probe-anchor")?.remove(),
      );
      await wheelTo(page, 0, 400);
    }
  });

  test("Tab into FAQ scrolls to its hold and keeps focus", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await getLandmarks(page);
    await page.focus("[data-section='hero'] a");
    let found = false;
    for (let i = 0; i < 40 && !found; i++) {
      await page.keyboard.press("Tab");
      await page.waitForTimeout(500);
      found = await page.evaluate(() => {
        const el = document.activeElement;
        return (
          !!el?.closest("[data-section='faq']") && el.tagName === "SUMMARY"
        );
      });
    }
    expect(found, "Tab reaches an FAQ summary").toBe(true);
    await settleStable(page);
    const state = await page.evaluate(() => {
      const s = document.querySelector("[data-section='faq'] summary")!;
      const wrap = s.closest("[data-ix='large']")!;
      return {
        y: window.scrollY,
        focused:
          document.activeElement === s ||
          document.activeElement?.tagName === "SUMMARY",
        wrapOpacity: Number(getComputedStyle(wrap).opacity),
      };
    });
    console.log("tab-to-faq:", JSON.stringify(state), "pin:", lm.pins.faq);
    expect(state.focused).toBe(true);
    expect(state.y).toBeGreaterThanOrEqual(lm.pins.faq.start - 5);
    expect(state.y).toBeLessThanOrEqual(lm.pins.faq.end);
    expect(state.wrapOpacity).toBeGreaterThan(0.9);
  });

  test("opening an FAQ item at its hold does not move the page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await getLandmarks(page);
    await wheelTo(
      page,
      Math.round((lm.pins.faq.start + lm.pins.faq.end) / 2),
      300,
    );
    const before = await page.evaluate(() => ({
      y: window.scrollY,
      docH: document.documentElement.scrollHeight,
    }));
    await page.locator("[data-section='faq'] summary").first().click();
    await page.waitForTimeout(900);
    const after = await page.evaluate(() => ({
      y: window.scrollY,
      docH: document.documentElement.scrollHeight,
      open: document.querySelector<HTMLDetailsElement>(
        "[data-section='faq'] details",
      )!.open,
    }));
    console.log("faq toggle:", JSON.stringify({ before, after }));
    expect(after.open).toBe(true);
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(2);
    expect(after.docH).toBe(before.docH);
  });

  test("reverse: holds match on the way back up", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const lm = await getLandmarks(page);
    const stops: [string, string][] = [
      ["solution", "solution"],
      ["how", "how-it-works"],
      ["faq", "faq"],
      ["cta", "cta"],
    ];
    const down: Record<string, number> = {};
    for (const [key, section] of stops) {
      await wheelTo(
        page,
        Math.round((lm.pins[key].start + lm.pins[key].end) / 2),
        400,
      );
      down[section] = await altOpacity(page);
    }
    await wheelTo(page, 0, 600);
    for (const [key, section] of [...stops].reverse()) {
      await wheelTo(
        page,
        Math.round((lm.pins[key].start + lm.pins[key].end) / 2),
        400,
      );
      const up = await altOpacity(page);
      const top = await page.evaluate(
        (n) =>
          Math.round(
            document
              .querySelector(`[data-section="${n}"]`)!
              .getBoundingClientRect().top,
          ),
        section,
      );
      expect(
        Math.abs(top - lm.headerH),
        `${section} top on way up`,
      ).toBeLessThanOrEqual(5);
      expect(
        Math.abs(up - down[section]),
        `${section} tone on way up`,
      ).toBeLessThanOrEqual(0.03);
    }
  });

  test("frame pacing p95 < 50ms under 4x CPU throttle across the page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStaged(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const sampling = page.evaluate(() =>
      new Promise<number[]>((resolve) => {
        const stamps: number[] = [];
        const t0 = performance.now();
        const loop = (t: number) => {
          stamps.push(t);
          if (t - t0 < 25000) requestAnimationFrame(loop);
          else resolve(stamps);
        };
        requestAnimationFrame(loop);
      }).then((stamps) => stamps.slice(1).map((t, i) => t - stamps[i])),
    );
    // Scroll through the whole page while frames are sampled.
    const docH = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    for (let y = 0; y < docH; y += 1200) {
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(120);
    }
    const deltas = await sampling;
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    // Trim the first second of stamps (post-load settle jank).
    const trimmed = deltas.slice(60);
    const sorted = [...trimmed].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
    console.log(
      `frame p95 (scrolling, 4x CPU): ${p95.toFixed(1)}ms n=${sorted.length}`,
    );
    expect(p95).toBeLessThan(50);
  });
});

test("390px fallback: no layer system, no pins, opaque sections", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "no-preference",
  });
  const page = await ctx.newPage();
  await page.goto("/", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const state = await page.evaluate(() => ({
    staged: document
      .querySelector("[data-hero-stage]")
      ?.classList.contains("is-staged"),
    layer: !!document.querySelector(".section-bg-layer"),
    spacers: document.querySelectorAll(".pin-spacer").length,
    faqBg: getComputedStyle(document.querySelector("[data-section='faq']")!)
      .backgroundColor,
    solutionBg: getComputedStyle(
      document.querySelector("[data-section='solution']")!,
    ).backgroundColor,
  }));
  expect(state.staged).toBe(false);
  expect(state.layer).toBe(false);
  expect(state.spacers).toBe(0);
  expect(state.faqBg).toBe("rgb(242, 242, 242)");
  expect(state.solutionBg).toBe("rgb(242, 242, 242)");
  await ctx.close();
});
