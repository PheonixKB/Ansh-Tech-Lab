import { test, expect } from "@playwright/test";

test.describe("Home hero -> proof -> problem scroll transitions", () => {
  // Wheel-driven tests take minutes in headless software rendering;
  // same budget as the other scroll suites.
  test.setTimeout(300000);

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 968 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    // Ensure we start at the top
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(100); // Let animations settle
  });

  test("START FRAME: reticle at hero position (70% x, 55% y), scale 1, H1/lead/buttons visible", async ({
    page,
  }) => {
    const hero = page.locator("[data-section='hero']");
    const h1 = hero.locator("h1, [data-ix='heading']").first();
    const lead = hero.locator("[data-ix='lead']").first();
    const primaryBtn = hero.locator("a.btn-primary").first();
    const secondaryBtn = hero.locator("a.btn-secondary").first();
    const reticle = page.locator("[data-hero-bg] .scope");

    await expect(h1).toBeVisible();
    await expect(lead).toBeVisible();
    await expect(primaryBtn).toBeVisible();
    await expect(secondaryBtn).toBeVisible();

    // Reticle should be at hero position (right side, ~70% across, ~55% down)
    const reticleBox = await reticle.boundingBox();
    const viewport = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
    }));
    expect(reticleBox).not.toBeNull();
    if (reticleBox) {
      const centerX = reticleBox.x + reticleBox.width / 2;
      const centerY = reticleBox.y + reticleBox.height / 2;
      expect(centerX / viewport.width).toBeGreaterThan(0.6);
      expect(centerX / viewport.width).toBeLessThan(0.85);
      expect(centerY / viewport.height).toBeGreaterThan(0.45);
      expect(centerY / viewport.height).toBeLessThan(0.7);
    }

    // Reticle should be at scale 1 (not huge)
    const transform = await reticle.evaluate(
      (el) => getComputedStyle(el).transform,
    );
    expect(transform).not.toContain("scale(2");
    expect(transform).not.toContain("scale(3");
    expect(transform).not.toContain("scale(4");
  });

  test("START FRAME: reload at mid-page restores hero frame", async ({
    page,
  }) => {
    // Scroll down to middle of proof section
    await page.evaluate(() => window.scrollTo(0, 1000));
    await page.waitForTimeout(100);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(100);

    // Should be back at hero HOLD A
    const hero = page.locator("[data-section='hero']");
    const h1 = hero.locator("h1, [data-ix='heading']").first();
    const lead = hero.locator("[data-ix='lead']").first();
    const primaryBtn = hero.locator("a.btn-primary").first();
    const secondaryBtn = hero.locator("a.btn-secondary").first();

    await expect(h1).toBeVisible();
    await expect(lead).toBeVisible();
    await expect(primaryBtn).toBeVisible();
    await expect(secondaryBtn).toBeVisible();

    const reticle = page.locator("[data-hero-bg] .scope");
    const reticleBox = await reticle.boundingBox();
    const viewport = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
    }));
    if (reticleBox) {
      const centerX = reticleBox.x + reticleBox.width / 2;
      expect(centerX / viewport.width).toBeGreaterThan(0.6);
      expect(centerX / viewport.width).toBeLessThan(0.85);
    }
  });

  test("NO EMPTY SECTION: scroll with mouse.wheel, viewport never empty", async ({
    page,
  }) => {
    const hero = page.locator("[data-section='hero']");
    const proof = page.locator("[data-section='social-proof']");
    const problem = page.locator("[data-section='problem']");

    // Small wheel steps, check at each step
    for (let i = 0; i < 30; i++) {
      await page.mouse.wheel(0, 80);
      await page.waitForTimeout(50);

      // At each step, either hero text, proof text, problem intro,
      // the proof grey layer, or the reticle should be visible
      // (the hero-out -> proof-in crossfade has a brief moment
      // where only the grey layer and reticle are on screen).
      const heroVisible = await hero
        .locator("[data-hero-fade]")
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).opacity) > 0.5);
      const proofVisible = await proof
        .locator(
          "[data-proof-eyebrow], [data-proof-heading], [data-proof-card]",
        )
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).opacity) > 0.5);
      const problemVisible = await problem
        .locator("[data-ix='eyebrow'], h2, [data-ix='lead']")
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).opacity) > 0.5);
      const transitionVisible = await page.evaluate(() => {
        const bg = document.querySelector(".section-bg-layer__tone--alt");
        const wrap = document.querySelector("[data-hero-bg]");
        const bgOpacity = bg
          ? Number.parseFloat(getComputedStyle(bg).opacity)
          : 0;
        const wrapOpacity = wrap
          ? Number.parseFloat(getComputedStyle(wrap).opacity)
          : 0;
        return bgOpacity > 0.05 || wrapOpacity > 0.3;
      });

      const anyVisible =
        heroVisible || proofVisible || problemVisible || transitionVisible;
      expect(anyVisible).toBe(true);
    }
  });

  test("NO HORIZONTAL SCROLLBAR: document.scrollWidth === viewport width at all steps", async ({
    page,
  }) => {
    for (let i = 0; i < 20; i++) {
      await page.mouse.wheel(0, 150);
      await page.waitForTimeout(50);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow).toBe(false);
    }
  });

  test("HOLD B: proof section visible, reticle quarter at bottom-right", async ({
    page,
  }) => {
    // Wait for the staged build before measuring the pin spacer;
    // pre-build the spacer does not exist and distance reads 0.
    await page.waitForFunction(() =>
      document
        .querySelector("[data-hero-stage]")
        ?.classList.contains("is-staged"),
    );
    // Scroll deterministically to 85% of the hero -> proof base
    // travel (4.5vh of the stage pin; the pin now also carries
    // the hand-off, intro hold and carousel).
    await page.evaluate(() => {
      window.scrollTo(0, window.innerHeight * 4.5 * 0.85);
    });
    await page.waitForTimeout(1500);

    const proof = page.locator("[data-section='social-proof']");
    const proofHeading = proof.locator("[data-proof-heading]");
    await expect(proofHeading).toBeVisible();

    const reticle = page.locator("[data-hero-bg] .scope");
    const reticleBox = await reticle.boundingBox();
    const viewport = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
    }));
    if (reticleBox) {
      const centerX = reticleBox.x + reticleBox.width / 2;
      const centerY = reticleBox.y + reticleBox.height / 2;
      // Reticle center should be near bottom-right of viewport
      expect(centerX / viewport.width).toBeGreaterThan(0.7);
      expect(centerY / viewport.height).toBeGreaterThan(0.7);
    }
  });

  test("HOLD C: problem intro visible (eyebrow, H2, lead all opacity 1)", async ({
    page,
  }) => {
    // Scroll continuously through both pins into the problem
    // section (no pauses, so label snap does not intervene).
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, 500);
    }
    await page.waitForTimeout(1200);

    const problem = page.locator("[data-section='problem']");
    const eyebrow = problem.locator("[data-ix='eyebrow']");
    const h2 = problem.locator("h2");
    const lead = problem.locator("[data-ix='lead']");

    await expect(eyebrow).toBeVisible();
    await expect(h2).toBeVisible();
    await expect(lead).toBeVisible();

    // Check computed opacity is 1
    const eyebrowOpacity = await eyebrow.evaluate((el) =>
      parseFloat(getComputedStyle(el).opacity),
    );
    const h2Opacity = await h2.evaluate((el) =>
      parseFloat(getComputedStyle(el).opacity),
    );
    const leadOpacity = await lead.evaluate((el) =>
      parseFloat(getComputedStyle(el).opacity),
    );

    expect(eyebrowOpacity).toBe(1);
    expect(h2Opacity).toBe(1);
    expect(leadOpacity).toBe(1);
  });

  test("NO SEAM: reticle never clipped at proof/problem boundary", async ({
    page,
  }) => {
    // Scroll through the transition area
    for (let i = 0; i < 15; i++) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(50);

      // Reticle should always be visible and not clipped
      const reticle = page.locator("[data-hero-bg] .scope");

      // During transitions, reticle may fade but should not be clipped (width/height > 0)
      const box = await reticle.boundingBox();
      if (box) {
        expect(box.width).toBeGreaterThan(10);
        expect(box.height).toBeGreaterThan(10);
      }
    }
  });

  test("Scrolling back to top restores start frame", async ({ page }) => {
    // Scroll down to problem section
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(200);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(200);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(200);

    // Scroll back up
    await page.mouse.wheel(0, -500);
    await page.waitForTimeout(200);
    await page.mouse.wheel(0, -500);
    await page.waitForTimeout(200);
    await page.mouse.wheel(0, -500);
    await page.waitForTimeout(200);

    // Should be back at HOLD A
    const hero = page.locator("[data-section='hero']");
    const h1 = hero.locator("h1, [data-ix='heading']").first();
    const lead = hero.locator("[data-ix='lead']").first();
    await expect(h1).toBeVisible();
    await expect(lead).toBeVisible();

    const reticle = page.locator("[data-hero-bg] .scope");
    const reticleBox = await reticle.boundingBox();
    const viewport = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
    }));
    if (reticleBox) {
      const centerX = reticleBox.x + reticleBox.width / 2;
      expect(centerX / viewport.width).toBeGreaterThan(0.6);
      expect(centerX / viewport.width).toBeLessThan(0.85);
    }
  });

  test("Only one TargetScope exists on the page", async ({ page }) => {
    const scopeCount = await page.locator("svg.scope").count();
    expect(scopeCount).toBe(1);
  });

  test("Problem heading word-by-word reveal works at HOLD C", async ({
    page,
  }) => {
    // Scroll continuously through both pins (no snap pauses).
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, 500);
    }
    await page.waitForTimeout(1200);

    const problemHeading = page.locator("[data-section='problem'] h2");
    // SplitText wraps each word in a div (no .word class in GSAP 3.15)
    const words = problemHeading.locator("div");
    const wordCount = await words.count();
    expect(wordCount).toBeGreaterThan(1);
    // All words should be visible at HOLD C
    for (let i = 0; i < wordCount; i++) {
      await expect(words.nth(i)).toBeVisible();
    }
  });

  test("Proof heading word-by-word reveal works at HOLD B", async ({
    page,
  }) => {
    await page.waitForFunction(() =>
      document
        .querySelector("[data-hero-stage]")
        ?.classList.contains("is-staged"),
    );
    await page.evaluate(() => {
      window.scrollTo(0, window.innerHeight * 4.5 * 0.85);
    });
    await page.waitForTimeout(1500);

    const proofHeading = page.locator("[data-proof-heading]");
    const words = proofHeading.locator("div");
    const wordCount = await words.count();
    expect(wordCount).toBeGreaterThan(1);
    for (let i = 0; i < wordCount; i++) {
      await expect(words.nth(i)).toBeVisible();
    }
  });
});

test.describe("Fallback modes", () => {
  test("Mobile (360px) - no staging, reticle in hero, content visible", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");

    const hero = page.locator("[data-section='hero']");
    const h1 = hero.locator("h1, [data-ix='heading']").first();
    const lead = hero.locator("[data-ix='lead']").first();
    await expect(h1).toBeVisible();
    await expect(lead).toBeVisible();

    // Reticle artwork is display:none below 768px by design
    const reticle = page.locator("[data-hero-bg] .scope");
    await expect(reticle).toBeHidden();

    // All sections should be visible
    const problem = page.locator("[data-section='problem']");
    await expect(problem.locator("h2")).toBeVisible();
  });

  test("Reduced motion - no animations, reticle in hero, all content visible", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");

    const hidden = await page.evaluate(
      () =>
        [...document.querySelectorAll("[data-ix], h1, h2")].filter(
          (e) => getComputedStyle(e).opacity === "0",
        ).length,
    );
    expect(hidden).toBe(0);

    // Reticle should be in hero at original position
    const reticle = page.locator("[data-hero-bg] .scope");
    await expect(reticle).toBeVisible();

    await ctx.close();
  });
});
