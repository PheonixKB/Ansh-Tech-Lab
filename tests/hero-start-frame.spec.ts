import { test, expect } from "@playwright/test";

// Test sizes from task requirements
const sizes = [
  { width: 1920, height: 1080 },
  { width: 1900, height: 968 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
];

for (const size of sizes) {
  test.describe(`Hero START FRAME at ${size.width}x${size.height}`, () => {
    test(`reticle position at load, 300ms, 1500ms, and after reload`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });

      // Helper to measure reticle and hero elements
      const measure = async () => {
        return await page.evaluate(() => {
          const scope = document.querySelector<SVGElement>(".scope");
          const hero = document.querySelector<HTMLElement>(
            "[data-section='hero']",
          );
          const h1 = hero?.querySelector<HTMLElement>(
            "h1, [data-ix='heading']",
          );
          const lead = hero?.querySelector<HTMLElement>("[data-ix='lead']");
          const buttons = hero?.querySelectorAll<HTMLElement>(".btn");

          if (!scope || !hero) return null;

          const scopeRect = scope.getBoundingClientRect();
          const heroRect = hero.getBoundingClientRect();
          const h1Rect = h1?.getBoundingClientRect();
          const leadRect = lead?.getBoundingClientRect();
          const btn1Rect = buttons?.[0]?.getBoundingClientRect();
          const btn2Rect = buttons?.[1]?.getBoundingClientRect();

          return {
            scope: {
              left: scopeRect.left,
              top: scopeRect.top,
              width: scopeRect.width,
              height: scopeRect.height,
              cx: scopeRect.left + scopeRect.width / 2,
              cy: scopeRect.top + scopeRect.height / 2,
            },
            hero: {
              width: heroRect.width,
              height: heroRect.height,
              top: heroRect.top,
            },
            h1: h1Rect
              ? {
                  left: h1Rect.left,
                  right: h1Rect.right,
                  top: h1Rect.top,
                  width: h1Rect.width,
                  height: h1Rect.height,
                }
              : null,
            lead: leadRect
              ? {
                  left: leadRect.left,
                  top: leadRect.top,
                  width: leadRect.width,
                  height: leadRect.height,
                }
              : null,
            buttons: [
              btn1Rect
                ? {
                    left: btn1Rect.left,
                    top: btn1Rect.top,
                    width: btn1Rect.width,
                    height: btn1Rect.height,
                  }
                : null,
              btn2Rect
                ? {
                    left: btn2Rect.left,
                    right: btn2Rect.right,
                    top: btn2Rect.top,
                    width: btn2Rect.width,
                    height: btn2Rect.height,
                  }
                : null,
            ],
            viewport: {
              width: window.innerWidth,
              height: window.innerHeight,
            },
          };
        });
      };

      // Measure at load (0ms)
      const atLoad = await measure();
      expect(atLoad).not.toBeNull();
      if (!atLoad) return;

      // Wait 300ms
      await page.waitForTimeout(300);
      const at300ms = await measure();
      expect(at300ms).not.toBeNull();

      // Wait 1500ms total (1200ms more)
      await page.waitForTimeout(1200);
      const at1500ms = await measure();
      expect(at1500ms).not.toBeNull();

      // Reload and measure again
      await page.reload({ waitUntil: "networkidle" });
      const afterReload = await measure();
      expect(afterReload).not.toBeNull();

      // All measurements should be identical (within 2px tolerance)
      const tolerance = 2;

      // Reticle centre from the CSS: 620px box, right offset 2% of
      // hero width at >=1280px, -120px below that; vertically the
      // centre of the hero area below the sticky header.
      const rightOffset =
        atLoad.viewport.width >= 1280 ? atLoad.viewport.width * 0.02 : -120;
      const expectedCx = atLoad.viewport.width - rightOffset - 310;
      const expectedCy = atLoad.hero.height * 0.5 + atLoad.hero.top;

      // At load
      expect(Math.abs(atLoad.scope.cx - expectedCx)).toBeLessThan(
        atLoad.viewport.width * 0.02,
      );
      expect(Math.abs(atLoad.scope.cy - expectedCy)).toBeLessThan(
        atLoad.hero.height * 0.02,
      );

      // At 300ms - should be same as at load
      expect(Math.abs(at300ms!.scope.cx - atLoad.scope.cx)).toBeLessThanOrEqual(
        tolerance,
      );
      expect(Math.abs(at300ms!.scope.cy - atLoad.scope.cy)).toBeLessThanOrEqual(
        tolerance,
      );
      expect(
        Math.abs(at300ms!.scope.width - atLoad.scope.width),
      ).toBeLessThanOrEqual(tolerance);

      // At 1500ms - should be same as at load
      expect(
        Math.abs(at1500ms!.scope.cx - atLoad.scope.cx),
      ).toBeLessThanOrEqual(tolerance);
      expect(
        Math.abs(at1500ms!.scope.cy - atLoad.scope.cy),
      ).toBeLessThanOrEqual(tolerance);
      expect(
        Math.abs(at1500ms!.scope.width - atLoad.scope.width),
      ).toBeLessThanOrEqual(tolerance);

      // After reload - should be same as at load
      expect(
        Math.abs(afterReload!.scope.cx - atLoad.scope.cx),
      ).toBeLessThanOrEqual(tolerance);
      expect(
        Math.abs(afterReload!.scope.cy - atLoad.scope.cy),
      ).toBeLessThanOrEqual(tolerance);
      expect(
        Math.abs(afterReload!.scope.width - atLoad.scope.width),
      ).toBeLessThanOrEqual(tolerance);

      // H1, lead, buttons must be visible (non-zero dimensions)
      expect(atLoad.h1).not.toBeNull();
      expect(atLoad.h1!.width).toBeGreaterThan(0);
      expect(atLoad.h1!.height).toBeGreaterThan(0);
      expect(atLoad.lead).not.toBeNull();
      expect(atLoad.lead!.width).toBeGreaterThan(0);
      expect(atLoad.buttons[0]).not.toBeNull();
      expect(atLoad.buttons[1]).not.toBeNull();

      // H1, lead and buttons must sit in identical boxes at load
      // and after fonts/build settle (the start frame must not
      // move while the staged transition builds).
      if (atLoad.h1 && at1500ms?.h1) {
        expect(Math.abs(at1500ms.h1.left - atLoad.h1.left)).toBeLessThanOrEqual(
          tolerance,
        );
        expect(Math.abs(at1500ms.h1.top - atLoad.h1.top)).toBeLessThanOrEqual(
          tolerance,
        );
      }
      if (atLoad.buttons[1] && at1500ms?.buttons[1]) {
        expect(
          Math.abs(at1500ms.buttons[1]!.right! - atLoad.buttons[1]!.right!),
        ).toBeLessThanOrEqual(tolerance);
      }

      // Scroll down and back to top - should restore exact boxes
      await page.mouse.wheel(0, 2000);
      await page.waitForTimeout(1000);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);

      const afterScrollBack = await measure();
      expect(afterScrollBack).not.toBeNull();
      expect(
        Math.abs(afterScrollBack!.scope.cx - atLoad.scope.cx),
      ).toBeLessThanOrEqual(tolerance);
      expect(
        Math.abs(afterScrollBack!.scope.cy - atLoad.scope.cy),
      ).toBeLessThanOrEqual(tolerance);
      expect(
        Math.abs(afterScrollBack!.scope.width - atLoad.scope.width),
      ).toBeLessThanOrEqual(tolerance);
    });

    test(`only one TargetScope exists`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });
      const count = await page.locator(".scope").count();
      expect(count).toBe(1);
    });

    test(`no horizontal scroll at any step`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/", { waitUntil: "networkidle" });

      const checkScrollWidth = async () => {
        return await page.evaluate(() => {
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          };
        });
      };

      let dims = await checkScrollWidth();
      expect(dims.scrollWidth).toBe(dims.innerWidth);

      // Scroll down in steps
      for (let i = 0; i < 5; i++) {
        await page.mouse.wheel(0, 800);
        await page.waitForTimeout(300);
        dims = await checkScrollWidth();
        expect(dims.scrollWidth).toBe(dims.innerWidth);
      }

      // Scroll back up
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
      dims = await checkScrollWidth();
      expect(dims.scrollWidth).toBe(dims.innerWidth);
    });
  });
}

test.describe("Hero START FRAME - Fallback layouts", () => {
  test("768px fallback - reticle in hero at original place", async ({
    page,
  }) => {
    // Short screens take the fallback path by design
    // (stage query requires min-height 640px).
    await page.setViewportSize({ width: 768, height: 600 });
    await page.goto("/", { waitUntil: "networkidle" });

    const scope = page.locator(".scope");
    await expect(scope).toBeVisible();

    // In fallback, reticle should be in the hero section (not fixed layer)
    const isInHero = await page.evaluate(() => {
      const scope = document.querySelector(".scope");
      const hero = document.querySelector("[data-section='hero']");
      return hero?.contains(scope);
    });
    expect(isInHero).toBe(true);

    // No is-staged class on stage
    const isStaged = await page.evaluate(() => {
      const stage = document.querySelector("[data-hero-stage]");
      return stage?.classList.contains("is-staged");
    });
    expect(isStaged).toBe(false);
  });

  test("360px fallback - reticle hidden or in hero", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });

    // In fallback, reticle should be in the hero section (not fixed layer)
    const isInHero = await page.evaluate(() => {
      const scope = document.querySelector(".scope");
      const hero = document.querySelector("[data-section='hero']");
      return hero?.contains(scope);
    });
    expect(isInHero).toBe(true);

    // No is-staged class on stage
    const isStaged = await page.evaluate(() => {
      const stage = document.querySelector("[data-hero-stage]");
      return stage?.classList.contains("is-staged");
    });
    expect(isStaged).toBe(false);
  });

  test("reduced motion - no staging, reticle in hero", async ({ browser }) => {
    const ctx = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 900 },
    });
    const page = await ctx.newPage();
    await page.goto("/", { waitUntil: "networkidle" });

    // No is-staged class
    const isStaged = await page.evaluate(() => {
      const stage = document.querySelector("[data-hero-stage]");
      return stage?.classList.contains("is-staged");
    });
    expect(isStaged).toBe(false);

    // Reticle should be in hero
    const isInHero = await page.evaluate(() => {
      const scope = document.querySelector(".scope");
      const hero = document.querySelector("[data-section='hero']");
      return hero?.contains(scope);
    });
    expect(isInHero).toBe(true);

    await ctx.close();
  });
});
