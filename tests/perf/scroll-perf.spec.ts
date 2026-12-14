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
    elements: Record<string, { top: number; left: number; width: number; height: number }>;
  }>;
  traceData?: {
    rasterTimes: number[];
    paintEventsPerFrame: number[];
    layerRerasterizations: number;
  };
}

async function runScrollPerfTest(page: any, viewport: { width: number; height: number }, deltaY: number, interval: number, name: string): Promise<PerfMetrics> {
  await page.setViewportSize(viewport);
  await page.goto("/", { waitUntil: "networkidle" });
  
  // Wait for staged layout to be ready
  await page.waitForFunction(() => 
    document.querySelector("[data-hero-stage]")?.classList.contains("is-staged")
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
          elements[key] = { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
        }
      }
      
      perfData.elementPositions.push({ frame: perfData.frameCount, scrollY, elements });
      
      requestAnimationFrame(recordRAF);
    }
    requestAnimationFrame(recordRAF);
    
    // Track long animation frames
    if ("PerformanceObserver" in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.entryType === "long-animation-frame" || entry.entryType === "longtask") {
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
            if (entry.entryType === "layout-shift" && !(entry as any).hadRecentInput) {
              perfData.layoutShifts.push({
                value: (entry as any).value,
                hadRecentInput: (entry as any).hadRecentInput,
                sources: (entry as any).sources?.map((s: any) => ({
                  node: s.node?.nodeName + (s.node?.id ? "#" + s.node.id : "") + (s.node?.className ? "." + s.node.className.split(" ")[0] : ""),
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
  const totalScrolls = Math.ceil((await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)) / deltaY);
  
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

async function captureTrace(page: any, viewport: { width: number; height: number }, name: string): Promise<any> {
  await page.setViewportSize(viewport);
  await page.goto("/", { waitUntil: "networkidle" });
  
  await page.waitForFunction(() => 
    document.querySelector("[data-hero-stage]")?.classList.contains("is-staged")
  );
  
  // Start tracing
  await page.context().tracing.start({ 
    screenshots: true, 
    snapshots: true,
    categories: ["devtools.timeline", "disabled-by-default-devtools.timeline.frame"],
  });
  
  // Scroll through hero->proof transition
  const stage = await page.locator("[data-hero-stage]");
  const stageHeight = await stage.evaluate((el: HTMLElement) => el.offsetHeight);
  const scrollDistance = stageHeight * 2;
  
  for (let i = 0; i < 30; i++) {
    await page.mouse.wheel(0, scrollDistance / 30);
    await page.waitForTimeout(50);
  }
  
  // Stop tracing
  const tracePath = path.join(process.cwd(), `tests/perf/results/trace-${name}.zip`);
  await page.context().tracing.stop({ path: tracePath });
  
  // Note: Full trace analysis requires Chrome DevTools or Node.js trace parser
  // For now we return the path for manual analysis
  return { tracePath };
}

function printMetricsTable(metrics: PerfMetrics, label: string) {
  console.log(`\n=== ${label} ===`);
  console.log(`rAF p50: ${metrics.rAF.p50.toFixed(2)}ms, p95: ${metrics.rAF.p95.toFixed(2)}ms, max: ${metrics.rAF.max.toFixed(2)}ms`);
  console.log(`Long animation frames: ${metrics.longAnimationFrames.length}`);
  if (metrics.longAnimationFrames.length > 0) {
    const maxLAF = Math.max(...metrics.longAnimationFrames.map(f => f.duration));
    console.log(`  Max LAF duration: ${maxLAF.toFixed(2)}ms`);
  }
  console.log(`Layout shifts (CLS): ${metrics.layoutShifts.reduce((sum, s) => sum + s.value, 0).toFixed(4)}`);
  console.log(`Frames recorded: ${metrics.rAF.timestamps.length}`);
  console.log(`Element position samples: ${metrics.elementPositions.length}`);
}

function saveResults(metrics: PerfMetrics, name: string) {
  const dir = path.join(process.cwd(), "tests/perf/results");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, `${name}-results.json`),
    JSON.stringify(metrics, null, 2)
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
    test(`scroll perf ${viewport.name} ${pattern.name}`, async ({ page, browserName }) => {
      // Skip if not Chromium (CDP throttle only works on Chromium)
      if (browserName !== "chromium") {
        test.skip();
        return;
      }
      
      // Enable CDP CPU throttle 4x
      const client = await page.context().newCDPSession(page);
      await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      
      const metrics = await runScrollPerfTest(page, viewport, pattern.deltaY, pattern.interval, `${viewport.name}-${pattern.name}`);
      
      printMetricsTable(metrics, `${viewport.name} ${pattern.name}`);
      saveResults(metrics, `before-${viewport.name}-${pattern.name}`);
      
      // Basic assertions for "before" state - we expect failures
      // These will be updated after fixes
      console.log("NOTE: This is the BEFORE measurement. Fixes not yet applied.");
    });
  }
}

test("capture trace for hero->proof transition", async ({ page, browserName }) => {
  if (browserName !== "chromium") {
    test.skip();
    return;
  }
  
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  
  await captureTrace(page, { width: 1920, height: 970 }, "hero-proof-transition");
  console.log("Trace captured. Open in Chrome DevTools > Performance > Load profile to analyze.");
});
