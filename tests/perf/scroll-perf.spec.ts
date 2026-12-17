import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";

interface PerfMetrics {
  rAF: {
    timestamps: number[];
    deltas: number[];
    p50: number;
    p95: number;
    max: number;
  };
  longAnimationFrames: Array<{
    duration: number;
    startTime: number;
  }>;
  layoutShifts: Array<{
    value: number;
    hadRecentInput: boolean;
    sources: Array<{
      node: string;
      currentRect: { x: number; y: number; width: number; height: number };
      previousRect: { x: number; y: number; width: number; height: number };
    }>;
  }>;
  elementPositions: Array<{
    frame: number;
    scrollY: number;
    elements: Record<
      string,
      { top: number; left: number; width: number; height: number }
    >;
  }>;
  traceData?: {
    rasterTimes: number[];
    paintEventsPerFrame: number[];
    layerRerasterizations: number;
  };
}

async function runScrollPerfTest(
  page: any,
  viewport: { width: number; height: number },
  deltaY: number,
  interval: number,
  name: string,
): Promise<PerfMetrics> {
  await page.setViewportSize(viewport);
  await page.goto("/", { waitUntil: "networkidle" });

  // Wait for staged layout to be ready
  await page.waitForFunction(() =>
    document
      .querySelector("[data-hero-stage]")
      ?.classList.contains("is-staged"),
  );

  // Inject performance measurement script
  await page.addInitScript(() => {
    (window as any).__perfData = {
      rAFTimestamps: [] as number[],
      longAnimationFrames: [] as any[],
      layoutShifts: [] as any[],
      elementPositions: [] as any[],
      frameCount: 0,
      lastScrollY: 0,
    };
  });

  await page.evaluate(() => {
    const perfData = (window as any).__perfData;

    // Track rAF timestamps
    function recordRAF(timestamp: number) {
      perfData.rAFTimestamps.push(timestamp);
      perfData.frameCount++;

      // Record element positions each frame
      const scrollY = window.scrollY;
      const elements: Record<string, any> = {};

      const trackSelectors = {
        heroH1: "[data-section='hero'] [data-ix='heading']",
        proofH2: "[data-section='social-proof'] h1",
        problemH2: "[data-section='problem'] h2",
        reticleWrapper: "[data-hero-bg]",
      };

      for (const [key, selector] of Object.entries(trackSelectors)) {
        const el = document.querySelector(selector);
        if (el) {
          const rect = el.getBoundingClientRect();
          elements[key] = {
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          };
        }
      }

      perfData.elementPositions.push({
        frame: perfData.frameCount,
        scrollY,
        elements,
      });

      requestAnimationFrame(recordRAF);
    }
    requestAnimationFrame(recordRAF);

    // Track long animation frames
    if ("PerformanceObserver" in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (
              entry.entryType === "long-animation-frame" ||
              entry.entryType === "longtask"
            ) {
              perfData.longAnimationFrames.push({
                duration: entry.duration,
                startTime: entry.startTime,
              });
            }
          }
        });
        observer.observe({ type: "long-animation-frame", buffered: true });
      } catch (e) {
        try {
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.entryType === "longtask") {
                perfData.longAnimationFrames.push({
                  duration: entry.duration,
                  startTime: entry.startTime,
                });
              }
            }
          });
          observer.observe({ type: "longtask", buffered: true });
        } catch (e2) {
          // Not supported
        }
      }

      // Track layout shifts
      try {
        const clsObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (
              entry.entryType === "layout-shift" &&
              !(entry as any).hadRecentInput
            ) {
              perfData.layoutShifts.push({
                value: (entry as any).value,
                hadRecentInput: (entry as any).hadRecentInput,
                sources:
                  (entry as any).sources?.map((s: any) => ({
                    node:
                      s.node?.nodeName +
                      (s.node?.id ? "#" + s.node.id : "") +
                      (s.node?.className
                        ? "." + s.node.className.split(" ")[0]
                        : ""),
                    currentRect: s.currentRect,
                    previousRect: s.previousRect,
                  })) || [],
              });
            }
          }
        });
        clsObserver.observe({ type: "layout-shift", buffered: true });
      } catch (e) {
        // Not supported
      }
    }
  });

  // Perform the scroll
  const totalScrolls = Math.ceil(
    (await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    )) / deltaY,
  );

  for (let i = 0; i < totalScrolls; i++) {
    await page.mouse.wheel(0, deltaY);
    await page.waitForTimeout(interval);
  }

  // Scroll back up
  for (let i = 0; i < totalScrolls; i++) {
    await page.mouse.wheel(0, -deltaY);
    await page.waitForTimeout(interval);
  }

  // Wait for any pending rAF
  await page.waitForTimeout(500);

  // Collect results
  const metrics = await page.evaluate(() => {
    const perfData = (window as any).__perfData;
    const timestamps = perfData.rAFTimestamps;
    const deltas = [];
    for (let i = 1; i < timestamps.length; i++) {
      deltas.push(timestamps[i] - timestamps[i - 1]);
    }
    deltas.sort((a, b) => a - b);
    const p50 = deltas[Math.floor(deltas.length * 0.5)] || 0;
    const p95 = deltas[Math.floor(deltas.length * 0.95)] || 0;
    const max = deltas[deltas.length - 1] || 0;

    return {
      rAF: { timestamps, deltas, p50, p95, max },
      longAnimationFrames: perfData.longAnimationFrames,
      layoutShifts: perfData.layoutShifts,
      elementPositions: perfData.elementPositions,
    };
  });

  return metrics;
}

async function captureTrace(
  page: any,
  viewport: { width: number; height: number },
  name: string,
): Promise<any> {
  await page.setViewportSize(viewport);
  await page.goto("/", { waitUntil: "networkidle" });

  await page.waitForFunction(() =>
    document
      .querySelector("[data-hero-stage]")
      ?.classList.contains("is-staged"),
  );

  // Start tracing
  await page.context().tracing.start({
    screenshots: true,
    snapshots: true,
    categories: [
      "devtools.timeline",
      "disabled-by-default-devtools.timeline.frame",
    ],
  });

  // Scroll through hero->proof transition
  const stage = await page.locator("[data-hero-stage]");
  const stageHeight = await stage.evaluate(
    (el: HTMLElement) => el.offsetHeight,
  );
  const scrollDistance = stageHeight * 2;

  for (let i = 0; i < 30; i++) {
    await page.mouse.wheel(0, scrollDistance / 30);
    await page.waitForTimeout(50);
  }

  // Stop tracing
  const tracePath = path.join(
    process.cwd(),
    `tests/perf/results/trace-${name}.zip`,
  );
  await page.context().tracing.stop({ path: tracePath });

  // Note: Full trace analysis requires Chrome DevTools or Node.js trace parser
  // For now we return the path for manual analysis
  return { tracePath };
}

function printMetricsTable(metrics: PerfMetrics, label: string) {
  console.log(`\n=== ${label} ===`);
  console.log(
    `rAF p50: ${metrics.rAF.p50.toFixed(2)}ms, p95: ${metrics.rAF.p95.toFixed(2)}ms, max: ${metrics.rAF.max.toFixed(2)}ms`,
  );
  console.log(`Long animation frames: ${metrics.longAnimationFrames.length}`);
  if (metrics.longAnimationFrames.length > 0) {
    const maxLAF = Math.max(
      ...metrics.longAnimationFrames.map((f) => f.duration),
    );
    console.log(`  Max LAF duration: ${maxLAF.toFixed(2)}ms`);
  }
  console.log(
    `Layout shifts (CLS): ${metrics.layoutShifts.reduce((sum, s) => sum + s.value, 0).toFixed(4)}`,
  );
  console.log(`Frames recorded: ${metrics.rAF.timestamps.length}`);
  console.log(`Element position samples: ${metrics.elementPositions.length}`);
}

function saveResults(metrics: PerfMetrics, name: string) {
  const dir = path.join(process.cwd(), "tests/perf/results");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, `${name}-results.json`),
    JSON.stringify(metrics, null, 2),
  );
}

test.describe.configure({ retries: 0 });

const viewports = [
  { width: 1920, height: 970, name: "1920x970" },
  { width: 1280, height: 720, name: "1280x720" },
];

const scrollPatterns = [
  { deltaY: 100, interval: 60, name: "delta100-60ms" },
  { deltaY: 120, interval: 100, name: "delta120-100ms" },
];

for (const viewport of viewports) {
  for (const pattern of scrollPatterns) {
    test(`scroll perf ${viewport.name} ${pattern.name}`, async ({
      page,
      browserName,
    }) => {
      // Skip if not Chromium (CDP throttle only works on Chromium)
      if (browserName !== "chromium") {
        test.skip();
        return;
      }

      // Enable CDP CPU throttle 4x
      const client = await page.context().newCDPSession(page);
      await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

      const metrics = await runScrollPerfTest(
        page,
        viewport,
        pattern.deltaY,
        pattern.interval,
        `${viewport.name}-${pattern.name}`,
      );

      printMetricsTable(metrics, `${viewport.name} ${pattern.name}`);
      saveResults(metrics, `before-${viewport.name}-${pattern.name}`);

      // Basic assertions for "before" state - we expect failures
      // These will be updated after fixes
      console.log(
        "NOTE: This is the BEFORE measurement. Fixes not yet applied.",
      );
    });
  }
}

test("capture trace for hero->proof transition", async ({
  page,
  browserName,
}) => {
  if (browserName !== "chromium") {
    test.skip();
    return;
  }

  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await captureTrace(
    page,
    { width: 1920, height: 970 },
    "hero-proof-transition",
  );
  console.log(
    "Trace captured. Open in Chrome DevTools > Performance > Load profile to analyze.",
  );
});

// ---------------------------------------------------------------------
// Range-specific scroll perf measurement: Challenge carousel,
// Challenge->Solution hand-off, Solution section.
// Scrolls through each range in small steps and records rAF deltas
// and element positions during that range only.
// ---------------------------------------------------------------------

interface RangeMetrics {
  rAF: { p50: number; p95: number; max: number; deltas: number[] };
  longAnimationFrames: number;
  framesOver20ms: number;
  totalFrames: number;
  changedFramesPerSecond: number;
  cardSpeedRatio?: number;
  reticleLagMs?: number;
}

async function measureRange(
  page: any,
  startY: number,
  endY: number,
  rangeName: string,
): Promise<RangeMetrics> {
  const metrics = await page.evaluate(
    ({ startY, endY }: { startY: number; endY: number }) => {
      const perfData = (window as any).__perfData;
      perfData.rAFTimestamps = [];
      perfData.longAnimationFrames = [];
      perfData.frameCount = 0;

      function recordRAF(timestamp: number) {
        perfData.rAFTimestamps.push(timestamp);
        perfData.frameCount++;
        requestAnimationFrame(recordRAF);
      }
      requestAnimationFrame(recordRAF);

      if ("PerformanceObserver" in window) {
        try {
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.entryType === "long-animation-frame") {
                perfData.longAnimationFrames.push({
                  duration: entry.duration,
                  startTime: entry.startTime,
                });
              }
            }
          });
          observer.observe({ type: "long-animation-frame", buffered: true });
        } catch {
          // Not supported
        }
      }

      return { startY, endY };
    },
    { startY, endY },
  );

  // Scroll to range start and let ScrollSmoother settle
  await page.evaluate((y: number) => window.scrollTo(0, y), startY);
  await page.waitForTimeout(500);

  // Capture start element positions (once, outside the hot path)
  const startPositions = await page.evaluate(() => {
    const els: Record<string, any> = {};
    const sel = "[data-section='problem'] [data-ix='large']";
    const nodes = document.querySelectorAll(sel);
    nodes.forEach((n, i) => {
      const r = n.getBoundingClientRect();
      els[`card${i + 1}`] = { top: r.top, left: r.left };
    });
    const reticle = document.querySelector("[data-hero-bg]");
    if (reticle) {
      const r = reticle.getBoundingClientRect();
      els.reticle = { top: r.top, left: r.left };
    }
    return { scrollY: window.scrollY, ...els };
  });

  // Single scroll to end — ScrollSmoother animates smoothly; measure rAF during it
  await page.evaluate((y: number) => window.scrollTo(0, y), endY);

  // Wait for ScrollSmoother to complete smoothing (longer for large ranges)
  await page.waitForTimeout(8000);

  // Capture end element positions
  const endPositions = await page.evaluate(() => {
    const els: Record<string, any> = {};
    const sel = "[data-section='problem'] [data-ix='large']";
    const nodes = document.querySelectorAll(sel);
    nodes.forEach((n, i) => {
      const r = n.getBoundingClientRect();
      els[`card${i + 1}`] = { top: r.top, left: r.left };
    });
    const reticle = document.querySelector("[data-hero-bg]");
    if (reticle) {
      const r = reticle.getBoundingClientRect();
      els.reticle = { top: r.top, left: r.left };
    }
    return { scrollY: window.scrollY, ...els };
  });

  // Collect and compute metrics
  const result = await page.evaluate(() => {
    const perfData = (window as any).__perfData;
    const timestamps = perfData.rAFTimestamps;
    const deltas: number[] = [];
    for (let i = 1; i < timestamps.length; i++) {
      deltas.push(timestamps[i] - timestamps[i - 1]);
    }
    deltas.sort((a, b) => a - b);
    const p50 = deltas[Math.floor(deltas.length * 0.5)] || 0;
    const p95 = deltas[Math.floor(deltas.length * 0.95)] || 0;
    const max = deltas[deltas.length - 1] || 0;
    const framesOver20 = deltas.filter((d) => d > 20).length;
    const totalFrames = deltas.length;

    // Changed frames per second: approximate via frames / elapsed time
    const elapsedSeconds =
      (timestamps[timestamps.length - 1] - timestamps[0]) / 1000 || 1;
    const changedFps = totalFrames / elapsedSeconds;

    return {
      p50,
      p95,
      max,
      framesOver20,
      totalFrames,
      changedFps,
      longAnimationFrames: perfData.longAnimationFrames.length,
    };
  });

  // Card speed ratio computed in Node scope (has access to start/end positions)
  let cardSpeedRatio: number | undefined;
  const scrollTravel = Math.abs(endPositions.scrollY - startPositions.scrollY);
  if (scrollTravel > 0 && startPositions.card1 && endPositions.card1) {
    const cardTravel = Math.abs(
      endPositions.card1.top - startPositions.card1.top,
    );
    cardSpeedRatio = cardTravel / scrollTravel;
  }

  return {
    rAF: { p50: result.p50, p95: result.p95, max: result.max, deltas: [] },
    longAnimationFrames: result.longAnimationFrames,
    framesOver20ms: result.framesOver20,
    totalFrames: result.totalFrames,
    changedFramesPerSecond: result.changedFps,
    cardSpeedRatio: result.cardSpeedRatio,
    reticleLagMs: undefined,
  };
}

function printRangeMetrics(metrics: RangeMetrics, label: string) {
  const pctOver20 =
    metrics.totalFrames > 0
      ? ((metrics.framesOver20ms / metrics.totalFrames) * 100).toFixed(1)
      : "0";
  console.log(`\n=== ${label} ===`);
  console.log(
    `  rAF p50: ${metrics.rAF.p50.toFixed(2)}ms, p95: ${metrics.rAF.p95.toFixed(2)}ms, max: ${metrics.rAF.max.toFixed(2)}ms`,
  );
  console.log(`  Frames > 20ms: ${metrics.framesOver20ms}/${metrics.totalFrames} (${pctOver20}%)`);
  console.log(`  Long animation frames: ${metrics.longAnimationFrames}`);
  console.log(`  Changed frames/sec: ${metrics.changedFramesPerSecond.toFixed(1)}`);
  if (metrics.cardSpeedRatio !== undefined) {
    console.log(`  Card speed ratio: ${metrics.cardSpeedRatio.toFixed(2)}`);
  }
  if (metrics.reticleLagMs !== undefined) {
    console.log(`  Reticle lag: ${metrics.reticleLagMs.toFixed(0)}ms`);
  }
}

const PERF_VIEWPORT = { width: 1440, height: 900, name: "1440x900" };

test("scroll perf: Challenge carousel, hand-off, Solution section (before)", async ({
  page,
  browserName,
}) => {
  test.setTimeout(120000);
  if (browserName !== "chromium") {
    test.skip();
    return;
  }

  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.setViewportSize(PERF_VIEWPORT);
  await page.goto("/", { waitUntil: "networkidle" });

  await page.waitForFunction(() =>
    document
      .querySelector("[data-hero-stage]")
      ?.classList.contains("is-staged"),
  );

  // Initialize perf data
  await page.evaluate(() => {
    (window as any).__perfData = {
      rAFTimestamps: [] as number[],
      longAnimationFrames: [] as any[],
      elementPositions: [] as any[],
      frameCount: 0,
    };
  });

  // Get section landmarks
  const landmarks = await page.evaluate(() => {
    const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
    const spacer = stage.parentElement as HTMLElement;
    const headerH = document
      .querySelector("header")!
      .getBoundingClientRect().height;
    const vh = window.innerHeight;
    const start = spacer.offsetTop - headerH;
    const dist = spacer.offsetHeight - stage.offsetHeight;
    const end = start + dist;

    const BASE_PIN_VH = 4.5;
    const HANDOFF_VH = 1;
    const INTRO_VH = 1;
    const CHALLENGE_STEP_VH = 22;
    const SOLUTION_LEAD_IN_VH = 5;
    const SOLUTION_STEP_VH = 22;
    const SOLUTION_LEAD_OUT_VH = 30;

    const handoffStart = start + BASE_PIN_VH * vh;
    const handoffEnd = handoffStart + HANDOFF_VH * vh;
    const introEnd = handoffEnd + INTRO_VH * vh;
    const carouselStart = introEnd;
    const carouselEnd = carouselStart + 4 * CHALLENGE_STEP_VH * vh;

    // Solution pin start is right after stage pin end
    const solutionPinStart = end;
    const solutionHoldStart = solutionPinStart + 0.72 * vh;
    const solutionCarouselStart = solutionHoldStart;
    const solutionCarouselEnd =
      solutionCarouselStart +
      (SOLUTION_LEAD_IN_VH + 4 * SOLUTION_STEP_VH + SOLUTION_LEAD_OUT_VH) * vh;

    return {
      stageStart: start,
      stageEnd: end,
      headerH,
      vh,
      challengeCarouselStart: carouselStart,
      challengeCarouselEnd: carouselEnd,
      challengeHandoffStart: handoffStart,
      challengeHandoffEnd: handoffEnd,
      solutionCarouselStart,
      solutionCarouselEnd,
    };
  });

  console.log("\n=== Section Landmarks ===");
  console.log(JSON.stringify(landmarks, null, 2));

  // Measure Challenge carousel
  const challengeMetrics = await measureRange(
    page,
    landmarks.challengeCarouselStart,
    landmarks.challengeCarouselEnd,
    "Challenge carousel",
  );
  printRangeMetrics(challengeMetrics, "Challenge carousel (before)");

  // Measure Challenge -> Solution hand-off (reticle travels right to left)
  const handoffMetrics = await measureRange(
    page,
    landmarks.challengeHandoffStart,
    landmarks.challengeHandoffEnd,
    "Challenge->Solution hand-off",
  );
  printRangeMetrics(handoffMetrics, "Challenge->Solution hand-off (before)");

  // Measure Solution carousel
  const solutionMetrics = await measureRange(
    page,
    landmarks.solutionCarouselStart,
    landmarks.solutionCarouselEnd,
    "Solution carousel",
  );
  printRangeMetrics(solutionMetrics, "Solution carousel (before)");

  console.log("\nNOTE: These are BEFORE measurements. Fixes not yet applied.");
});
