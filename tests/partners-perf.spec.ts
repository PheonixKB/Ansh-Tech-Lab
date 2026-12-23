import { expect, test } from "@playwright/test";

// Partners carousel performance measurement.
// Measures rAF frame times during auto-rotation at 3 viewports,
// with 4x CPU throttle. Takes screenshots at 3 moments.

const VIEWPORTS = [
  { width: 1440, height: 900, label: "1440x900" },
  { width: 1024, height: 768, label: "1024x768" },
  { width: 390, height: 844, label: "390x844" },
] as const;

test("partners carousel: frame times and screenshots at 3 viewports", async ({
  page,
}) => {
  test.setTimeout(120000);
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  // Enable rAF timing collection
  await page.addInitScript(() => {
    (window as any).__rafTimes = [];
    const origRAF = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      return origRAF((t: number) => {
        (window as any).__rafTimes.push(t);
        cb(t);
      });
    };
  });

  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    await page.goto("/?partners-loop=6", { waitUntil: "load" });

    // Marquee mode only at >=768px; mobile uses static grid.
    const isMarquee = vp.width >= 768;
    if (isMarquee) {
      await page.waitForFunction(
        () => !!(window as unknown as { partnersDebug?: unknown }).partnersDebug,
        { timeout: 15000 },
      );
    }
    await page.locator("[data-section='partners']").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);

    // Reset rAF times and record for 3 seconds
    await page.evaluate(() => {
      (window as any).__rafTimes = [];
    });
    await page.waitForTimeout(3000);

    const rafTimes: number[] = await page.evaluate(
      () => (window as any).__rafTimes,
    );
    const deltas: number[] = [];
    for (let i = 1; i < rafTimes.length; i++) {
      deltas.push(rafTimes[i] - rafTimes[i - 1]);
    }
    deltas.sort((a, b) => a - b);
    const p50 = deltas[Math.floor(deltas.length * 0.5)] || 0;
    const p95 = deltas[Math.floor(deltas.length * 0.95)] || 0;
    const max = deltas[deltas.length - 1] || 0;
    const over20 = deltas.filter((d) => d > 20).length;
    const pctOver20 =
      deltas.length > 0 ? ((over20 / deltas.length) * 100).toFixed(1) : "0";

    console.log(`\n=== ${vp.label} ===`);
    console.log(`  rAF frames: ${rafTimes.length}`);
    console.log(`  p50: ${p50.toFixed(2)}ms, p95: ${p95.toFixed(2)}ms, max: ${max.toFixed(2)}ms`);
    console.log(`  Frames > 20ms: ${over20}/${deltas.length} (${pctOver20}%)`);

    // Screenshot at this viewport
    await page.screenshot({
      path: `screenshots/partners/partners-${vp.width}.png`,
      fullPage: false,
    });
  }
});

test("partners carousel: reduced motion is static", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "load" });
  await page.locator("[data-section='partners']").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);

  const track = page.locator("[data-partners-track]");
  const display = await track.evaluate((el) =>
    getComputedStyle(el as HTMLElement).display,
  );
  expect(display).toBe("none");

  const grid = page.locator("[data-partners-grid]");
  const gridDisplay = await grid.evaluate((el) =>
    getComputedStyle(el as HTMLElement).display,
  );
  expect(gridDisplay).not.toBe("none");

  await page.screenshot({
    path: "screenshots/partners/partners-reduced-motion.png",
    fullPage: false,
  });
});
