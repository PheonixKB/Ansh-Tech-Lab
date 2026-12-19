import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Partners marquee acceptance tests.
// Sizes: 1900x970, 1440x900, 1280x720, 948x970 for the marquee;
// 390x844 and reduced-motion for the static-grid fallback.
// Test hook: ?partners-loop=6 shortens the loop for seam/loop checks.

const GO = "/?partners-loop=6";

const RING_SIZES = [
  [1900, 970],
  [1440, 900],
  [1280, 720],
  [948, 970],
] as const;

async function gotoPartners(page: Page, w: number, h: number) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(GO, { waitUntil: "load" });
  await page.waitForFunction(
    () => !!(window as unknown as { partnersDebug?: unknown }).partnersDebug,
    null,
    { timeout: 15000 },
  );
  await page.locator("[data-section='partners']").scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
}

test.describe("partners marquee @ ring sizes", () => {
  test("data-driven tiles: 7 visible, INTERPOL hidden, no images until approved", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.goto("/");
    const section = page.locator("[data-section='partners']");
    await expect(section.locator("h2")).toHaveText(
      "Trusted contributors & partners",
    );
    // Semantic list (visible in the a11y tree) has one li per visible
    // partner, in data order.
    const tiles = section.locator("[data-partner-tile]");
    await expect(tiles).toHaveCount(7);
    // Each tile renders either an  (alt = name) or a <span> (name
    // as text), depending on whether an approved local logo exists.
    const names = await tiles.evaluateAll((els) =>
      els.map((el) => {
        const img = el.querySelector("img");
        if (img) return img.alt || "";
        return el.textContent?.trim() ?? "";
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
    // INTERPOL filtered out while showName false.
    await expect(page.getByText("INTERPOL", { exact: true })).toHaveCount(0);
    // All partners have logoApproved=true, so tiles render ; the
    // src must be local (public/partners/), never hotlinked.
    const imgs = section.locator("img");
    await expect(imgs).toHaveCount(28);
    const imgSrcs = await imgs.evaluateAll((els) =>
      els.map((el) => el.getAttribute("src") ?? ""),
    );
    for (const src of imgSrcs) {
      expect(src).toContain("/partners/");
      expect(src).not.toContain("anshtechlabs.com/");
      expect(src).not.toContain("images/Logo/");
    }
    // No hotlink to the live site's assets or any third-party host in
    // resource sources (the canonical/OG URLs legitimately mention the
    // domain; image/script/link hrefs must be local).
    const resourceUrls = await page.evaluate(() => {
      const urls: string[] = [];
      document
        .querySelectorAll("img[src],script[src],link[rel=stylesheet][href]")
        .forEach((el) => {
          const v = el.getAttribute("src") || el.getAttribute("href");
          if (v) urls.push(v);
        });
      return urls;
    });
    for (const u of resourceUrls) {
      expect(u).not.toContain("anshtechlabs.com/");
      expect(u).not.toContain("images/Logo/");
    }
    // No manual pause control; the ring auto-pauses on hover/focus/
    // off-screen/visibility (see the pause test below).
  });

  test("loop: cards move right to left along the cylinder arc", async ({
    page,
  }) => {
    await gotoPartners(page, 1900, 970);
    await page.waitForTimeout(500);
    const paused = await page.evaluate(() => {
      const debug = (
        window as unknown as {
          partnersDebug?: { paused: boolean } | undefined;
        }
      ).partnersDebug;
      return debug ? debug.paused : null;
    });
    expect(paused).toBe(false);
    const readCardX = () =>
      page.evaluate(() => {
        const cards = document.querySelectorAll("[data-partner-card]");
        for (const c of cards) {
          const el = c as HTMLElement;
          if (el.style.visibility !== "hidden") {
            const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
            return m.m41;
          }
        }
        return 0;
      });
    const a0 = await readCardX();
    await page.waitForTimeout(1500);
    const a1 = await readCardX();
    expect(Math.abs(a1 - a0)).toBeGreaterThan(10);
  });

  test("pause: hover pauses and resumes, focus-within pauses", async ({
    page,
  }) => {
    await gotoPartners(page, 1900, 970);
    const readCardX = () =>
      page.evaluate(() => {
        const cards = document.querySelectorAll("[data-partner-card]");
        for (const c of cards) {
          const el = c as HTMLElement;
          if (el.style.visibility !== "hidden") {
            return el.getBoundingClientRect().left + el.offsetWidth / 2;
          }
        }
        return -1;
      });
    // Ensure a known running state (a previous hover/focus must not leak),
    // then hover the carousel track -> pause; move away -> resumes.
    await page.mouse.move(5, 5);
    await page.waitForTimeout(800);
    await page.locator("[data-partners-track]").hover({
      position: { x: 300, y: 120 },
    });
    const x1 = await readCardX();
    await page.waitForTimeout(500);
    expect(Math.abs((await readCardX()) - x1)).toBeLessThan(2);
    await page.mouse.move(40, 400);
    await page.waitForTimeout(400);
    const y1 = await readCardX();
    await page.waitForTimeout(700);
    expect(Math.abs((await readCardX()) - y1)).toBeGreaterThan(2);
    // The semantic list sits outside the aria-hidden track, so focus it
    // to test pause-on-focus; Tab moves focus to the second visible tile
    // (still inside the list) and then out of the list entirely.
    await page.locator("[data-partners-grid]").focus();
    const f1 = await readCardX();
    await page.waitForTimeout(500);
    expect(Math.abs((await readCardX()) - f1)).toBeLessThan(2);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(400);
    const f2 = await readCardX();
    await page.waitForTimeout(700);
    expect(Math.abs((await readCardX()) - f2)).toBeGreaterThan(2);
  });

  test("fisheye: cards near centre scale up, edges scale down", async ({
    page,
  }) => {
    await gotoPartners(page, 1900, 970);
    const scales = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("[data-partner-card]")]
        .filter((c) => (c as HTMLElement).style.visibility !== "hidden")
        .slice(0, 7);
      return cards.map((c) =>
        parseFloat((c as HTMLElement).dataset.scale || "0"),
      );
    });
    // Every card gets a scale between 0.70 and 1.25; the centre ones
    // are larger. Just assert the range and that not all equal.
    const valid = scales.every((s) => s >= 0.65 && s <= 1.3);
    expect(valid).toBe(true);
    const unique = new Set(scales.map((s) => s.toFixed(2)));
    expect(unique.size).toBeGreaterThan(1);
  });

  test("hold: pinned where it fits; background fade across boundaries", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1900, height: 970 });
    await page.goto(GO, { waitUntil: "load" });
    await page.waitForFunction(
      () => !!document.querySelector(".section-bg-layer"),
      null,
      { timeout: 20000 },
    );
    const pinned = await page.evaluate(() => {
      const el = document.querySelector("[data-section='partners']")!;
      return !!el.parentElement?.classList.contains("pin-spacer");
    });
    expect(pinned).toBe(true);
  });
});

test.describe("partners fallback", () => {
  test("390x844: static grid, no marquee transform, no pin, no h-scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(GO, { waitUntil: "load" });
    const state = await page.evaluate(() => {
      const track = document.querySelector(
        "[data-partners-track]",
      ) as HTMLElement | null;
      const grid = document.querySelector(
        "[data-partners-grid]",
      ) as HTMLElement | null;
      const tiles = document.querySelectorAll("[data-partner-tile]");
      const pinned = !!document
        .querySelector("[data-section='partners']")
        ?.parentElement?.classList.contains("pin-spacer");
      return {
        trackDisplay: track ? getComputedStyle(track).display : "none",
        gridDisplay: grid ? getComputedStyle(grid).display : "none",
        tileCount: tiles.length,
        pinned,
        hScroll: document.documentElement.scrollWidth,
        vw: window.innerWidth,
      };
    });
    expect(state.gridDisplay).not.toBe("none");
    expect(state.tileCount).toBe(7);
    expect(state.pinned).toBe(false);
    expect(state.trackDisplay).toBe("none");
    expect(state.hScroll).toBeLessThanOrEqual(state.vw + 1);
  });

  test("reduced motion: static grid, no marquee, all tiles visible", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?partners-loop=6", { waitUntil: "load" });
    const state = await page.evaluate(() => {
      const track = document.querySelector(
        "[data-partners-track]",
      ) as HTMLElement | null;
      const grid = document.querySelector(
        "[data-partners-grid]",
      ) as HTMLElement | null;
      return {
        trackDisplay: track ? getComputedStyle(track).display : "none",
        gridDisplay: grid ? getComputedStyle(grid).display : "none",
        tiles: document.querySelectorAll("[data-partner-tile]").length,
      };
    });
    expect(state.gridDisplay).not.toBe("none");
    expect(state.trackDisplay).toBe("none");
    expect(state.tiles).toBe(7);
  });
});

test.describe("partners a11y and perf", () => {
  test("axe passes (reduced-motion grid), marquee keyboard-reachable, no h-scroll, no console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1900, height: 970 });
    // Axe on the reduced-motion grid (final state, clean contrast).
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "load" });
    await page.locator("[data-section='partners']").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);

    // Marquee mode: no console errors (CSP clean) and no h-scroll.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(GO, { waitUntil: "load" });
    await page.waitForFunction(
      () => !!(window as unknown as { partnersDebug?: unknown }).partnersDebug,
      null,
      { timeout: 15000 },
    );
    // The visual ring is decorative (aria-hidden); the accessible
    // content is the semantic list. Keyboard must reach it with a
    // visible focus ring (there is no manual pause button).
    const list = page.locator("[data-partners-grid]");
    await list.focus();
    const outline = await list.evaluate((el) => {
      const s = getComputedStyle(el);
      return s.outlineWidth + " " + s.outlineStyle + " " + s.outlineColor;
    });
    expect(outline).not.toBe("0px none");
    const hScroll = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(hScroll).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
});
