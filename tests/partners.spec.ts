import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const GO = "/";

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

const readOffset = (page: Page) =>
  page.evaluate(() => {
    const t = document.querySelector<HTMLElement>("[data-partners-track]");
    if (!t) return 0;
    const tr = getComputedStyle(t).transform;
    if (!tr || tr === "none") return 0;
    const m3 = tr.match(/matrix3d\(([^)]+)\)/);
    if (m3) return parseFloat(m3[1].split(",")[12]); // translation x (negative)
    const m2 = tr.match(/matrix\(([^)]+)\)/);
    if (m2) return parseFloat(m2[1].split(",")[4]);
    return 0;
  });

// Scroll the page down until the marquee tick loop has started (track
// transform becomes a non-none matrix) and the offset goes negative (scrolling
// right to left). scroll-behavior is forced to auto to avoid smooth-scroll
// animation fighting the test's scroll steps.
async function awaitMarqueeReady(page: Page) {
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  let started = false;
  for (let i = 0; i < 80; i++) {
    const tr = await page.evaluate(() => {
      const t = document.querySelector<HTMLElement>("[data-partners-track]")!;
      return getComputedStyle(t).transform;
    });
    if (tr !== "none" && tr !== "") {
      started = true;
      break;
    }
    await page.evaluate(() => window.scrollBy(0, 200));
    await page.waitForTimeout(150);
  }
  expect(started).toBe(true);

  let moving = false;
  for (let i = 0; i < 50; i++) {
    const off = await readOffset(page);
    if (off < -1) {
      moving = true;
      break;
    }
    await page.waitForTimeout(100);
  }
  expect(moving).toBe(true);
}

async function gotoXL(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(GO, { waitUntil: "load" });
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await awaitMarqueeReady(page);
}

// ------------------------------------------------------------------
// Marquee mode
// ------------------------------------------------------------------

test.describe("partners marquee", () => {
  test("renders 7 partners in data order, INTERPOL hidden, local logos", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const section = page.locator("[data-section='partners']");
    await expect(section.locator("h2")).toHaveText(
      "Trusted contributors & partners",
    );
    await expect(section.locator("p[data-ix='lead']")).toHaveText(
      "Partners and contributors, not customers or deployments.",
    );
    const lis = section.locator("[data-partners-grid] li");
    await expect(lis).toHaveCount(7);
    const names = await lis.evaluateAll((els) =>
      els.map((el) => {
        const img = el.querySelector("img");
        return img ? img.alt || "" : (el.textContent?.trim() ?? "");
      }),
    );
    expect(names).toEqual([
      "NFSU",
      "COEDF",
      "CCoE",
      "i-hub",
      "SIIC",
      "DSCIwN",
      "n-coe",
    ]);
    await expect(page.getByText("INTERPOL", { exact: true })).toHaveCount(0);
    const imgs = section.locator(
      "[data-partners-track] img, [data-partners-grid] img",
    );
    for (const img of await imgs.all()) {
      const src = await img.getAttribute("src");
      expect(src).toContain("/partners/");
      expect(src).not.toContain("anshtechlabs.com/");
      expect(src).not.toContain("images/Logo/");
    }
  });

  test("moves right to left with no empty gap at the seam", async ({
    page,
  }) => {
    await gotoXL(page);
    // Sample the offset across a wrap: it must stay in [-setWidth, 0]
    // (right-to-left, never positive) and actually change (moving, not stuck).
    const samples: number[] = [];
    for (let i = 0; i < 10; i++) {
      samples.push(await readOffset(page));
      await page.waitForTimeout(300);
    }
    expect(Math.min(...samples)).toBeLessThanOrEqual(-1);
    expect(Math.max(...samples)).toBeLessThanOrEqual(0.5);
    expect(new Set(samples).size).toBeGreaterThan(1);
  });

  test("no pause control is exposed", async ({ page }) => {
    await gotoXL(page);
    await expect(
      page.getByRole("button", { name: /marquee|rotation/i }),
    ).toHaveCount(0);
    await expect(page.locator("[data-partners-toggle]")).toHaveCount(0);
  });

  test("hover pauses and resumes", async ({ page }) => {
    await gotoXL(page);
    const track = page.locator("[data-partners-track]");
    const box = await track.boundingBox();
    if (!box) throw new Error("track not rendered");
    await page.mouse.move(10, 10); // outside the marquee first
    await page.waitForTimeout(300);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(500); // let ease-out finish
    const h0 = await readOffset(page);
    await page.waitForTimeout(800);
    const h1 = await readOffset(page);
    expect(Math.abs(h1 - h0)).toBeLessThan(1);
    await page.mouse.move(10, 10);
    await page.waitForTimeout(600);
    const h2 = await readOffset(page);
    await page.waitForTimeout(800);
    const h3 = await readOffset(page);
    expect(Math.abs(h3 - h2)).toBeGreaterThan(2);
  });

  test("off screen pauses", async ({ page }) => {
    await gotoXL(page);
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollBy(0, 3000));
    await page.waitForTimeout(900);
    const p1 = await readOffset(page);
    await page.waitForTimeout(900);
    const p2 = await readOffset(page);
    expect(Math.abs(p2 - p1)).toBeLessThan(1);
  });
});

// ------------------------------------------------------------------
// Fallback (S, Short, reduced motion, no JavaScript)
// ------------------------------------------------------------------

test.describe("partners fallback", () => {
  test("390x844: static grid, 2 columns, marquee hidden", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(GO, { waitUntil: "load" });
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
    });
    await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(
        "[data-section='partners']",
      )!;
      el.scrollIntoView({ behavior: "auto", block: "start" });
    });
    await page.waitForTimeout(800);
    const state = await page.evaluate(() => {
      const s = document.querySelector<HTMLElement>(
        "[data-section='partners']",
      )!;
      const grid = s.querySelector<HTMLElement>("[data-partners-grid]")!;
      const marquee = s.querySelector<HTMLElement>("[data-partners-marquee]")!;
      const cs = getComputedStyle(grid);
      return {
        gridDisplay: cs.display,
        tileCount: grid.querySelectorAll("li").length,
        colCount: cs.gridTemplateColumns.split(/\s+/).filter(Boolean).length,
        marqueeHidden: marquee.hasAttribute("hidden"),
        hScroll: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    expect(state.gridDisplay).not.toBe("none");
    expect(state.tileCount).toBe(7);
    expect(state.colCount).toBe(2);
    expect(state.marqueeHidden).toBe(true);
    expect(state.hScroll).toBeLessThanOrEqual(1);
  });

  test("1366x600 Short: static grid, 4 columns", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 600 });
    await page.goto(GO, { waitUntil: "load" });
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
    });
    await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(
        "[data-section='partners']",
      )!;
      el.scrollIntoView({ behavior: "auto", block: "start" });
    });
    await page.waitForTimeout(800);
    const cols = await page.evaluate(() => {
      const grid = document.querySelector<HTMLElement>("[data-partners-grid]")!;
      return getComputedStyle(grid)
        .gridTemplateColumns.split(/\s+/)
        .filter(Boolean).length;
    });
    expect(cols).toBe(4);
  });

  test("reduced motion: static grid, marquee hidden", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(GO, { waitUntil: "load" });
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
    });
    await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(
        "[data-section='partners']",
      )!;
      el.scrollIntoView({ behavior: "auto", block: "start" });
    });
    await page.waitForTimeout(800);
    const state = await page.evaluate(() => {
      const s = document.querySelector<HTMLElement>(
        "[data-section='partners']",
      )!;
      const grid = s.querySelector<HTMLElement>("[data-partners-grid]")!;
      const marquee = s.querySelector<HTMLElement>("[data-partners-marquee]")!;
      return {
        gridDisplay: getComputedStyle(grid).display,
        tiles: grid.querySelectorAll("li").length,
        marqueeHidden: marquee.hasAttribute("hidden"),
      };
    });
    expect(state.gridDisplay).not.toBe("none");
    expect(state.tiles).toBe(7);
    expect(state.marqueeHidden).toBe(true);
  });
});

// ------------------------------------------------------------------
// Accessibility / CSP
// ------------------------------------------------------------------

test.describe("partners a11y and CSP", () => {
  test("axe passes on reduced-motion grid; marquee page has no console errors or h-scroll", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(String(e)));

    // Axe on the reduced-motion static grid (clean, static contrast).
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(GO, { waitUntil: "load" });
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
    });
    await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(
        "[data-section='partners']",
      )!;
      el.scrollIntoView({ behavior: "auto", block: "start" });
    });
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);

    // Marquee mode: no console errors (CSP clean) and no h-scroll.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(GO, { waitUntil: "load" });
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await awaitMarqueeReady(page);
    const hScroll = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(hScroll).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
});
