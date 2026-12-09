import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const paths = [
  "/",
  "/solutions/",
  "/solutions/strotpragna/",
  "/solutions/dronlyzer/",
  "/solutions/fingerprint-kit/",
  "/solutions/lea-solutions/",
  "/about/",
  "/contact/",
  "/privacy/",
];

for (const path of paths) {
  test.describe(path, () => {
    // Reduced motion = every element in its final state, so axe never measures a half-faded frame.
    test("no axe violations", async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(path);
      const results = await new AxeBuilder({ page }).analyze();
      await ctx.close();
      expect(results.violations).toEqual([]);
    });

    test("no console errors (incl. CSP) and no external requests", async ({
      page,
    }) => {
      const problems: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") problems.push(`console: ${m.text()}`);
      });
      page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
      page.on("request", (r) => {
        if (!r.url().startsWith("http://localhost:4321"))
          problems.push(`external: ${r.url()}`);
      });
      await page.goto(path, { waitUntil: "networkidle" });
      expect(problems).toEqual([]);
    });

    test("has one h1 and no horizontal scroll at 360px", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow).toBe(false);
    });
  });
}

test("CSP meta tag is present and the contact form cannot post", async ({
  page,
}) => {
  await page.goto("/");
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute("content");
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("form-action 'none'");
});

test("mobile menu opens and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  const toggle = page.locator("[data-nav-toggle]");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("contact form fields accept input and can be cleared", async ({
  page,
}) => {
  await page.goto("/contact/");
  await page.locator("#name").fill("Test User");
  await page.locator("#email").fill("test@example.com");
  await page.locator("#organization").fill("Example Org");
  await page.locator("#subject").fill("Demo request");
  await page.locator("#message").fill("Interested in a tailored demo.");

  await expect(page.locator("#name")).toHaveValue("Test User");
  await expect(page.locator("#email")).toHaveValue("test@example.com");
  await expect(
    page.getByRole("button", { name: "Request a Demo" }),
  ).toBeDisabled();

  const clearName = page.getByRole("button", { name: "Clear Full Name" });
  await expect(clearName).toBeVisible();
  await clearName.click();
  await expect(page.locator("#name")).toHaveValue("");
  await expect(clearName).toBeHidden();

  const clearMessage = page.getByRole("button", { name: "Clear Message" });
  await expect(clearMessage).toBeVisible();
  await clearMessage.click();
  await expect(page.locator("#message")).toHaveValue("");
  await expect(clearMessage).toBeHidden();
});

test("home page follows the seven-section landing structure", async ({
  page,
}) => {
  await page.goto("/");
  const order = await page
    .locator("main [data-section]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-section")));
  expect(order).toEqual([
    "hero",
    "social-proof",
    "problem",
    "solution",
    "how-it-works",
    "faq",
    "cta",
  ]);
  // Three steps in "How it works", one problem point per solution, four solution cards
  await expect(
    page.locator("[data-section='how-it-works'] [data-step]"),
  ).toHaveCount(3);
  await expect(page.locator("[data-section='problem'] li")).toHaveCount(4);
  await expect(page.locator("[data-section='solution'] article")).toHaveCount(
    4,
  );
});

test("the reticle artwork continues across the next four sections", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  const placements = [
    ["social-proof", "scope-backdrop--bottom-right"],
    ["problem", "scope-backdrop--top-right"],
    ["solution", "scope-backdrop--top-left"],
    ["how-it-works", "scope-backdrop--bottom-right"],
  ] as const;

  for (const [sectionName, placement] of placements) {
    const artwork = page.locator(
      `[data-section='${sectionName}'] .scope-panel__art > .scope-backdrop`,
    );
    await expect(artwork).toHaveCount(1);
    await expect(artwork).toHaveClass(new RegExp(placement));
    await expect(artwork).toHaveCSS("width", "1050px");
  }

  const gradientIds = await page
    .locator("svg.scope defs linearGradient")
    .evaluateAll((gradients) => gradients.map((gradient) => gradient.id));
  expect(new Set(gradientIds).size).toBe(gradientIds.length);
});

test("home hero primary CTA matches the navigation CTA colors", async ({
  page,
}) => {
  await page.goto("/");
  const heroCta = page.locator("[data-section='hero'] a.btn-primary");
  const navCta = page.locator("header nav > div > ul.hidden a.btn-primary");
  await expect(heroCta).toHaveCSS(
    "background-color",
    await navCta.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    ),
  );
  await expect(heroCta).toHaveCSS(
    "color",
    await navCta.evaluate((element) => getComputedStyle(element).color),
  );
});

test("challenge notes stack over one another and reverse on scroll up", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const section = page.locator("[data-section='problem']");
  const heading = section.locator("h2");
  await expect(heading).toHaveCSS("font-size", "48px");
  const eyebrow = section.locator(".eyebrow");
  const lead = section.locator("[data-ix='lead']");
  const sectionBounds = await section.boundingBox();
  const eyebrowBounds = await eyebrow.boundingBox();
  const headingBounds = await heading.boundingBox();
  const leadBounds = await lead.boundingBox();
  expect(sectionBounds).not.toBeNull();
  expect(eyebrowBounds).not.toBeNull();
  expect(headingBounds).not.toBeNull();
  expect(leadBounds).not.toBeNull();
  expect(Math.abs(eyebrowBounds!.y - sectionBounds!.y - 32)).toBeLessThan(2);
  const headingGap =
    headingBounds!.y - (eyebrowBounds!.y + eyebrowBounds!.height);
  expect(headingGap).toBeGreaterThanOrEqual(0);
  expect(headingGap).toBeLessThan(24);
  expect(leadBounds!.y).toBeGreaterThanOrEqual(
    headingBounds!.y + headingBounds!.height,
  );
  const notes = section.locator(".challenge-note");
  const firstNoteBounds = await notes.first().boundingBox();
  expect(firstNoteBounds).not.toBeNull();
  expect(
    firstNoteBounds!.y - (leadBounds!.y + leadBounds!.height),
  ).toBeGreaterThanOrEqual(48);
  await expect(notes).toHaveCount(4);
  await expect(notes.first()).toHaveCSS("position", "sticky");
  await expect(notes.first()).toHaveCSS("border-top-width", "1px");
  await expect(notes.first()).toHaveCSS("width", "416px");
  await expect(notes.first().getByRole("link")).toHaveAttribute(
    "href",
    "/solutions/strotpragna/",
  );
  await expect(notes.first().getByRole("link")).toHaveCSS("font-size", "20px");
  await expect(notes.first().getByRole("link")).toHaveCSS(
    "justify-content",
    "center",
  );
  await expect(notes.nth(1).getByRole("link")).toHaveAttribute(
    "href",
    "/solutions/dronlyzer/",
  );
  await expect(notes.nth(2).getByRole("link")).toHaveAttribute(
    "href",
    "/solutions/fingerprint-kit/",
  );
  await expect(notes.nth(3).getByRole("link")).toHaveAttribute(
    "href",
    "/solutions/lea-solutions/",
  );

  const layout = await notes.evaluateAll((elements) =>
    elements.map((element) => {
      const bounds = element.getBoundingClientRect();
      return {
        documentTop: bounds.top + window.scrollY,
        stickyTop: Number.parseFloat(getComputedStyle(element).top),
      };
    }),
  );
  const secondTop = layout[1].documentTop - layout[1].stickyTop + 1;
  await page.evaluate((top) => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, top);
  }, secondTop);

  const stacked = await notes.evaluateAll((elements) => {
    const first = elements[0].getBoundingClientRect();
    const second = elements[1].getBoundingClientRect();
    const topElement = document.elementFromPoint(
      second.left + second.width / 2,
      second.top + second.height / 2,
    );
    return {
      firstTop: first.top,
      secondTop: second.top,
      secondIsOnTop: elements[1].contains(topElement),
    };
  });
  expect(Math.abs(stacked.firstTop - stacked.secondTop)).toBeLessThan(2);
  expect(stacked.secondIsOnTop).toBe(true);

  const firstTop = layout[0].documentTop - layout[0].stickyTop + 1;
  await page.evaluate((top) => window.scrollTo(0, top), firstTop);
  const reversed = await notes.evaluateAll((elements) => ({
    firstTop: elements[0].getBoundingClientRect().top,
    secondTop: elements[1].getBoundingClientRect().top,
  }));
  expect(Math.abs(reversed.firstTop - layout[0].stickyTop)).toBeLessThan(2);
  expect(reversed.secondTop).toBeGreaterThan(reversed.firstTop);

  const nextSectionTop = await page
    .locator("[data-section='solution']")
    .evaluate(
      (element) => element.getBoundingClientRect().top + window.scrollY,
    );
  await page.evaluate((top) => window.scrollTo(0, top - 100), nextSectionTop);
  const nextBefore = await page
    .locator("[data-section='solution']")
    .evaluate((element) => element.getBoundingClientRect().top);
  await page.evaluate(() => window.scrollBy(0, 80));
  const nextAfter = await page
    .locator("[data-section='solution']")
    .evaluate((element) => element.getBoundingClientRect().top);
  expect(nextBefore).toBeGreaterThanOrEqual(99);
  expect(nextAfter).toBeLessThan(nextBefore);
  expect(nextAfter).toBeGreaterThanOrEqual(0);
});

test("home specialist section has the centered page heading and raised notes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const section = page.locator("[data-section='social-proof']");
  await expect(section.locator("h1")).toHaveText(
    "Built by specialists in digital investigation.",
  );
  await expect(page.locator("main h1")).toHaveCount(1);
  await expect(section.locator("h1")).toHaveCSS("text-align", "center");
  await expect(section.locator(".eyebrow")).toHaveCSS("position", "absolute");
  const eyebrowBounds = await section.locator(".eyebrow").boundingBox();
  const headingBounds = await section.locator("h1").boundingBox();
  const sectionBounds = await section.boundingBox();
  const notesBounds = await section.locator("ul").boundingBox();
  expect(eyebrowBounds).not.toBeNull();
  expect(headingBounds).not.toBeNull();
  expect(sectionBounds).not.toBeNull();
  expect(notesBounds).not.toBeNull();
  const eyebrowBottom = eyebrowBounds!.y + eyebrowBounds!.height;
  const notesTop = notesBounds!.y;
  const gapMidpoint = (eyebrowBottom + notesTop) / 2;
  const headingCenter = headingBounds!.y + headingBounds!.height / 2;
  expect(headingCenter).toBeLessThan(gapMidpoint);
  expect(gapMidpoint - headingCenter).toBeLessThan(24);
  const notesCenter = notesBounds!.y + notesBounds!.height / 2;
  expect(
    Math.abs(notesCenter - (sectionBounds!.y + sectionBounds!.height / 2)),
  ).toBeLessThan(2);

  const note = section.locator(".social-proof-note").first();
  const surface = note.locator(".social-proof-note__surface");
  const initialBackground = await surface.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  await note.hover();
  await expect
    .poll(() =>
      surface.evaluate((element) => getComputedStyle(element).backgroundColor),
    )
    .not.toBe(initialBackground);
  await expect
    .poll(() =>
      surface.evaluate((element) => getComputedStyle(element).boxShadow),
    )
    .not.toBe("none");
  await expect
    .poll(() =>
      surface.evaluate((element) => getComputedStyle(element).transform),
    )
    .not.toBe("none");
});

test("home FAQ opens and closes from the keyboard", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  const first = page.locator("[data-section='faq'] details").first();
  await expect(first).not.toHaveAttribute("open", "");
  await first.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("open", "");
  await page.keyboard.press("Enter");
  await expect(first).not.toHaveAttribute("open", "");
  await ctx.close();
});

test("reduced motion leaves all content visible", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  const hidden = await page.evaluate(
    () =>
      [...document.querySelectorAll("[data-ix], h1, h2")].filter(
        (e) => getComputedStyle(e).opacity === "0",
      ).length,
  );
  expect(hidden).toBe(0);
  await expect(
    page.locator("[data-section='problem'] .challenge-note").first(),
  ).toHaveCSS("position", "relative");
  await ctx.close();
});
