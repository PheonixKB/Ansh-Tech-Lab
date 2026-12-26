import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { problem } from "../src/data/home";
import { solutions } from "../src/data/solutions";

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

test("footer content is visible at scroll 0 and at max scroll", async ({
  page,
}) => {
  const checkFooter = async () => {
    const footer = page.locator("footer");
    await expect(footer).toBeVisible();
    const state = await footer.evaluate((el) => {
      const cs = getComputedStyle(el);
      const links = [...el.querySelectorAll("a")];
      return {
        opacity: cs.opacity,
        visibility: cs.visibility,
        links: links.map((a) => {
          const s = getComputedStyle(a);
          const r = a.getBoundingClientRect();
          return {
            opacity: s.opacity,
            visibility: s.visibility,
            hidden: r.width === 0 || r.height === 0,
          };
        }),
      };
    });
    expect(state.opacity).toBe("1");
    expect(state.visibility).toBe("visible");
    expect(state.links.length).toBeGreaterThan(0);
    expect(
      state.links.every(
        (l) => l.opacity === "1" && l.visibility === "visible" && !l.hidden,
      ),
    ).toBe(true);
  };

  for (const path of ["/", "/privacy/"]) {
    await page.goto(path);
    await checkFooter();
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await checkFooter();
  }
});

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

test("home page is one continuous flow in the agreed order", async ({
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
    "partners",
    "industries",
    "about-hero",
    "about-mission",
    "about-expertise",
    "about-how-we-work",
    "faq",
    "contact-form",
    "cta",
  ]);
  // Eyebrow numbers: proof 01, problem 02, solution 03, how 04,
  // partners 05, industries 06, About 07-09, FAQ 10.
  await expect(
    page.locator("[data-section='social-proof'] .eyebrow"),
  ).toContainText("01 /");
  await expect(page.locator("[data-section='problem'] .eyebrow")).toContainText(
    "02 /",
  );
  await expect(
    page.locator("[data-section='solution'] .eyebrow"),
  ).toContainText("03 /");
  await expect(
    page.locator("[data-section='how-it-works'] .eyebrow"),
  ).toContainText("04 /");
  await expect(
    page.locator("[data-section='partners'] .eyebrow"),
  ).toContainText("05 /");
  await expect(page.locator("[data-section='faq'] .eyebrow")).toContainText(
    "10 /",
  );
  // Three steps in "How it works", one problem point per solution, four solution cards
  await expect(
    page.locator("[data-section='how-it-works'] [data-step]"),
  ).toHaveCount(3);
  await expect(page.locator("[data-section='problem'] li")).toHaveCount(4);
  // Solution cards are the .solution-note cards (4); the audience links
  // are a separate list and not counted here.
  await expect(
    page.locator("[data-section='solution'] .solution-note"),
  ).toHaveCount(4);
});

test("partners section: 7 tiles, INTERPOL hidden, no images until approved", async ({
  page,
}) => {
  await page.goto("/");
  const section = page.locator("[data-section='partners']");
  await expect(section.locator("h2")).toHaveText(
    "Trusted contributors & partners",
  );
  // The accessible semantic list has one tile per visible partner (7;
  // INTERPOL showName false). In marquee mode this list is visually
  // hidden but still in the a11y tree.
  const tiles = section.locator("[data-partner-tile]");
  await expect(tiles).toHaveCount(7);
  const names = await tiles.evaluateAll((els) =>
    els.map((el) => el.textContent?.trim() ?? ""),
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
  // No <img> until a logo is approved and the local file exists.
  await expect(section.locator("img")).toHaveCount(0);
  // No hotlink to the live site's assets or the old live logo paths in
  // resource sources (canonical/og URLs legitimately name the domain).
  const resources = await page.evaluate(() => {
    const out: string[] = [];
    document
      .querySelectorAll("img[src],script[src],link[rel=stylesheet][href]")
      .forEach((el) => {
        const v = el.getAttribute("src") || el.getAttribute("href");
        if (v) out.push(v);
      });
    return out;
  });
  for (const u of resources) {
    expect(u).not.toContain("anshtechlabs.com/");
    expect(u).not.toContain("images/Logo/");
  }
  // The marquee pause button is present (marquee mode) with an
  // accessible name and aria-pressed.
  const toggle = section.getByRole("button", { name: /marquee|rotation/i });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("problem section copy: four pain-point cards from data, no product names", async ({
  page,
}) => {
  await page.goto("/");
  const section = page.locator("[data-section='problem']");
  // (a) Exactly 4 cards and the new H2.
  expect(problem.title).toBe("Digital evidence rarely sits in one place.");
  await expect(section.locator("h2")).toHaveText(problem.title);
  await expect(section.locator("[data-ix='lead']")).toHaveText(problem.lead);
  const cards = section.locator(".challenge-note");
  await expect(cards).toHaveCount(4);
  const textOf = async (loc: typeof cards) =>
    (await loc.evaluate((el) => el.textContent ?? ""))
      .replace(/\s+/g, " ")
      .trim();
  const titles: string[] = [];
  const texts: string[] = [];
  for (let i = 0; i < 4; i++) {
    // The card title is the category heading (.challenge-note__title);
    // there is no anchor in a problem card (no product/link).
    titles.push(await textOf(cards.nth(i).locator(".challenge-note__title")));
    texts.push(await textOf(cards.nth(i).locator(".challenge-note__body")));
    expect(await cards.nth(i).locator("a").count()).toBe(0);
  }
  // (d) Copy is read from the data files, not hard-coded in the
  // component: DOM strings equal the data values, and the
  // component source contains none of them.
  expect(titles).toEqual(problem.points.map((p) => p.label));
  expect(texts).toEqual(problem.points.map((p) => p.text));
  const astro = readFileSync("src/components/home/Problem.astro", "utf8");
  expect(astro).not.toContain(problem.title);
  expect(astro).not.toContain(problem.lead);
  for (const t of [...titles, ...texts]) expect(astro).not.toContain(t);
  // (b) No card title equals a product name or category label.
  const productLabels = solutions
    .flatMap((s) => [s.name, s.category])
    .map((w) => w.toLowerCase());
  for (const t of titles) {
    expect(productLabels).not.toContain(t.toLowerCase());
  }
  // (c) No Problem text (cards or lead) shares a run of 6+
  // consecutive words with any Solution blurb.
  const words = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  const shingles = (ws: string[]) => {
    const out = new Set<string>();
    for (let i = 0; i + 6 <= ws.length; i++)
      out.add(ws.slice(i, i + 6).join(" "));
    return out;
  };
  const blurbShingles = new Set(
    solutions.flatMap((s) => [...shingles(words(s.blurb))]),
  );
  for (const t of [...texts, problem.lead]) {
    for (const sh of shingles(words(t))) {
      expect(blurbShingles.has(sh)).toBe(false);
    }
  }
});

test("the reticle artwork continues across the next four sections", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  // One shared reticle (not per-section panels): a single scope
  // SVG lives in the fixed layer and travels across sections.
  await expect(page.locator("svg.scope")).toHaveCount(1);
  await expect(page.locator("[data-hero-bg]")).toHaveCount(1);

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

test("challenge cards carousel advances and reverses on scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoStagedHome(page);

  const section = page.locator("[data-section='problem']");
  const heading = section.locator("h2");
  await expect(heading).toHaveCSS("font-size", "48px");
  const eyebrow = section.locator(".eyebrow");
  const lead = section.locator("[data-ix='lead']");
  const notes = section.locator(".challenge-note");
  const firstNoteDoc = await notes.first().evaluate((el) => {
    const b = el.getBoundingClientRect();
    return {
      top: b.top + window.scrollY,
      x: b.x,
      width: b.width,
      height: b.height,
    };
  });
  const sectionDocTop = await section.evaluate((el) => {
    const b = el.getBoundingClientRect();
    return b.top + window.scrollY;
  });
  // Belt at scroll 0: u = -S, so every card is parked at the gate
  // fully outside the right edge (no pre-reveal in-flow offset).
  expect(firstNoteDoc.x).toBeGreaterThanOrEqual(1280 - 1);
  await expect(notes).toHaveCount(4);
  await expect(notes.first()).toHaveCSS("position", "relative");
  await expect(notes.first()).toHaveCSS("border-top-width", "1px");
  // BIG column width at 1280px: 0.53*vw - problemRingRadius - 24.
  expect(Math.abs(firstNoteDoc.width - 250.6)).toBeLessThan(4);
  // Card height is content-driven (min-height 210px). After the
  // problem-card redesign the link/CTA block is gone, so the first
  // card sits at its content height (210–260px); the belt pitch
  // re-measures from the tallest card.
  expect(firstNoteDoc.height).toBeGreaterThanOrEqual(200);
  expect(firstNoteDoc.height).toBeLessThanOrEqual(260);
  // Staged problem cards stay hidden until the problem pin
  // reveals them, so role-based link queries find nothing at
  // scroll 0. The current problem card structure is the category
  // heading + sentence only (no number/product name/Explore link;
  // see the problem-card redesign), so assert there is no anchor and
  // the card exposes the category text. The
  // visible/stacked behaviour is checked after scrolling below.
  await expect(notes.first().locator("a")).toHaveCount(0);
  // Category headings come from each solution's challenge title (no
  // invented copy); the card has no anchor link.
  const expectedTitles = solutions.map((s) => s.challenge.title);
  for (let i = 0; i < 4; i++) {
    await expect(notes.nth(i).locator(".challenge-note__title")).toHaveText(
      expectedTitles[i],
    );
  }

  // Carousel: after step 1 the first card is clipped above the
  // header bottom and the second card sits in the top slot.
  const lm = await getLandmarks(page);
  const carouselStart = lm.st2Start + lm.vh;
  const cardRects = () =>
    notes.evaluateAll((elements) =>
      elements.map((el) => {
        const b = el.getBoundingClientRect();
        return {
          top: b.top,
          bottom: b.bottom,
          opacity: Number(getComputedStyle(el).opacity),
        };
      }),
    );
  await settleAt(page, carouselStart + 0.8 * lm.vh);
  const afterStep = await cardRects();
  expect(afterStep[0].bottom).toBeLessThanOrEqual(lm.headerH + 1);
  // Belt rest gap: the top slot sits 16px below the header bottom.
  expect(Math.abs(afterStep[1].top - (lm.headerH + 16))).toBeLessThan(3);
  expect(afterStep[1].opacity).toBe(1);

  // Reverse: back at the intro hold the first card is restored.
  await settleAt(page, lm.st2Start + 0.85 * lm.vh);
  // Staged geometry at the intro hold (pre-reveal transforms at
  // scroll 0 make scroll-0 rects meaningless for eyebrow/heading).
  const boxes = await page.evaluate(() => {
    const r = (sel: string) => {
      const el = document.querySelector(sel) as HTMLElement;
      const b = el.getBoundingClientRect();
      return { y: b.top, height: b.height, bottom: b.bottom };
    };
    return {
      section: r("[data-section='problem']"),
      eyebrow: r("[data-section='problem'] .eyebrow"),
      heading: r("[data-section='problem'] h2"),
      lead: r("[data-section='problem'] [data-ix='lead']"),
    };
  });
  expect(Math.abs(boxes.eyebrow.y - boxes.section.y - 24)).toBeLessThan(2);
  const headingGap = boxes.heading.y - boxes.eyebrow.bottom;
  expect(headingGap).toBeGreaterThanOrEqual(16);
  // Measured staged rhythm: eyebrow at section top +24, H2 at
  // section top +80..88 (see problem-carousel BIG layout test).
  expect(headingGap).toBeLessThan(48);
  expect(boxes.lead.y).toBeGreaterThanOrEqual(boxes.heading.bottom);
  const reversed = await cardRects();
  expect(Math.abs(reversed[0].top - (lm.headerH + 16))).toBeLessThan(3);
  expect(reversed[0].opacity).toBe(1);
  expect(reversed[1].top).toBeGreaterThan(reversed[0].top);

  // After the final step every card is clipped above the header
  // bottom: the card area is empty at the handover.
  await settleAt(page, lm.st2End - 2);
  const atEnd = await cardRects();
  expect(atEnd.every((c) => c.bottom <= lm.headerH + 1)).toBe(true);
});

test("home specialist section has the centered page heading and raised notes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  // Measure the staged layout, not the pre-build unstaged boxes.
  await page.waitForFunction(() =>
    document
      .querySelector("[data-hero-stage]")
      ?.classList.contains("is-staged"),
  );

  const section = page.locator("[data-section='social-proof']");
  await expect(section.locator("h1")).toHaveText(
    "Built by specialists in digital investigation.",
  );
  await expect(page.locator("main h1")).toHaveCount(1);
  await expect(section.locator("h1")).toHaveCSS("text-align", "center");
  await expect(section.locator(".eyebrow")).toHaveCSS("position", "absolute");
  // Measure at the proof hold, settled: at scroll 0 the heading
  // still carries its pre-reveal transform offset.
  await page.evaluate(() => {
    const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
    const spacer = stage.parentElement as HTMLElement;
    const distance = spacer.offsetHeight - stage.offsetHeight;
    window.scrollTo(0, distance * 0.85);
  });
  await page.waitForTimeout(1500);
  const eyebrowBounds = await section.locator(".eyebrow").boundingBox();
  const headingBounds = await section.locator("h1").boundingBox();
  const sectionBounds = await section.boundingBox();
  const notesBounds = await section.locator("ul").boundingBox();
  expect(eyebrowBounds).not.toBeNull();
  expect(headingBounds).not.toBeNull();
  expect(sectionBounds).not.toBeNull();
  expect(notesBounds).not.toBeNull();
  // Current proof layout: eyebrow pinned to the corner, heading
  // centred above the notes column (both centred in the section
  // as one column, so neither centre coincides with the
  // section centre on its own).
  const headingCenterX = headingBounds!.x + headingBounds!.width / 2;
  const sectionCenterX = sectionBounds!.x + sectionBounds!.width / 2;
  expect(Math.abs(headingCenterX - sectionCenterX)).toBeLessThan(2);
  expect(notesBounds!.y).toBeGreaterThanOrEqual(
    headingBounds!.y + headingBounds!.height,
  );
  expect(eyebrowBounds!.y).toBeLessThan(headingBounds!.y);

  // Proof cards are revealed at the hold measured above, so the
  // note hover state exists.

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

// ---------------------------------------------------------------------
// Reticle journey helpers (proof -> problem travel, solution extension).
// Landmarks are measured, not assumed: pin 1 distance from the stage
// spacer, pin 2 from the problem section document position.
// ---------------------------------------------------------------------

async function gotoStagedHome(page: Page) {
  await page.goto("/", { waitUntil: "load" });
  await page.waitForFunction(
    () =>
      document
        .querySelector("[data-hero-stage]")
        ?.classList.contains("is-staged"),
    null,
    { timeout: 20000 },
  );
  await page.waitForTimeout(900);
}

async function getLandmarks(page: Page) {
  return page.evaluate(() => {
    const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
    const stageSpacer = stage.parentElement as HTMLElement;
    const headerH = document
      .querySelector("header")!
      .getBoundingClientRect().height;
    const solution = document.querySelector(
      "[data-section='solution']",
    ) as HTMLElement;
    const solutionDocTop =
      solution.getBoundingClientRect().top + window.scrollY;
    const vh = window.innerHeight;
    // One stage pin carries hero -> proof (4.5vh), the in-place
    // proof -> Problem hand-off (1vh), a 1vh intro hold, then the
    // card carousel (0.8vh per card). pin1Dist keeps its legacy
    // meaning (the hero -> proof base distance); st2Start is the
    // hand-off end (the legacy intro-hold start), so
    // st2Start + vh is the carousel start and st2End the stage
    // pin end.
    const stageStart = stageSpacer.offsetTop - headerH;
    const stagePinDist = stageSpacer.offsetHeight - stage.offsetHeight;
    const pin1Dist = 4.5 * vh;
    const handoffStart = stageStart + pin1Dist;
    const handoffEnd = handoffStart + vh;
    return {
      pin1Dist,
      headerH,
      vh,
      vw: window.innerWidth,
      stageStart,
      handoffStart,
      handoffEnd,
      carouselStart: handoffEnd + vh,
      st2Start: handoffEnd,
      st2End: stageStart + stagePinDist,
      solutionAtHeader: solutionDocTop - headerH,
      solutionDocTop,
      solutionBottomDoc: solutionDocTop + solution.offsetHeight,
    };
  });
}

async function wheelTo(page: Page, targetY: number) {
  for (let i = 0; i < 240; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (Math.abs(y - targetY) <= 1) return;
    const step = Math.sign(targetY - y) * Math.min(300, Math.abs(targetY - y));
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(70);
  }
}

async function settleAt(page: Page, targetY: number) {
  await wheelTo(page, targetY);
  let prev = -1;
  for (let i = 0; i < 50; i++) {
    const y = await page.evaluate(() => window.scrollY);
    if (Math.abs(y - prev) < 0.5 && Math.abs(y - targetY) <= 2) return y;
    prev = y;
    await page.waitForTimeout(120);
  }
  return page.evaluate(() => window.scrollY);
}

async function reticleState(page: Page) {
  return page.evaluate(() => {
    const wrap = document.querySelector("[data-hero-bg]") as HTMLElement;
    const r = wrap.getBoundingClientRect();
    const cs = getComputedStyle(wrap);
    const m = new DOMMatrixReadOnly(cs.transform);
    const sweep = wrap.querySelector(".scope-sweep");
    let sweepAngle: number | null = null;
    if (sweep) {
      const sm = new DOMMatrixReadOnly(getComputedStyle(sweep).transform);
      sweepAngle =
        Math.round(
          (((Math.atan2(sm.b, sm.a) * 180) / Math.PI + 360) % 360) * 10,
        ) / 10;
    }
    return {
      y: window.scrollY,
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      scale: m.a,
      opacity: Number.parseFloat(cs.opacity),
      visibility: cs.visibility,
      sweepAngle,
    };
  });
}

const travelSizes = [
  { width: 1918, height: 972 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
];

for (const size of travelSizes) {
  test.describe(`reticle proof to problem travel at ${size.width}x${size.height}`, () => {
    test.setTimeout(600000);

    test("continuity, right edge, boundary glue, arrival, no dead band, reverse", async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await gotoStagedHome(page);
      const lm = await getLandmarks(page);

      // Hero hold centre.
      const heroHold = await reticleState(page);
      // CSS-derived hero centre: right 2% at >=1280px, 620px box.
      const expectedHeroCx = size.width - size.width * 0.02 - 310;
      expect(Math.abs(heroHold.cx - expectedHeroCx)).toBeLessThanOrEqual(3);
      const heroCentreY = await page.evaluate(() => {
        const hero = document.querySelector(
          "[data-section='hero']",
        ) as HTMLElement;
        const wrap = document.querySelector("[data-hero-bg]") as HTMLElement;
        const hr = hero.getBoundingClientRect();
        const wr = wrap.getBoundingClientRect();
        return (wr.top + wr.height / 2 - hr.top) / hr.height;
      });
      expect(Math.abs(heroCentreY - 0.5)).toBeLessThanOrEqual(0.04);

      // Scroll to proof hold, then start the per-frame logger.
      await settleAt(page, lm.pin1Dist * 0.85);
      const proofHoldDown = await reticleState(page);

      await page.evaluate(() => {
        type F = {
          y: number;
          cx: number;
          cy: number;
          probTop: number;
          headerBottom: number;
          opacity: number;
          scale: number;
        };
        const win = window as unknown as { __frames: F[]; __logging: boolean };
        win.__frames = [];
        win.__logging = true;
        const problem = document.querySelector("[data-section='problem']")!;
        const wrap = document.querySelector("[data-hero-bg]") as HTMLElement;
        const header = document.querySelector("header")!;
        const loop = () => {
          if (!win.__logging) return;
          const wr = wrap.getBoundingClientRect();
          const cs = getComputedStyle(wrap);
          win.__frames.push({
            y: window.scrollY,
            cx: wr.left + wr.width / 2,
            cy: wr.top + wr.height / 2,
            probTop: problem.getBoundingClientRect().top,
            headerBottom: header.getBoundingClientRect().bottom,
            opacity: Number.parseFloat(cs.opacity),
            scale: new DOMMatrixReadOnly(cs.transform).a,
          });
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      });

      // Wheel in 100px steps from the proof hold to just past pin 2,
      // sampling the dead-band check at each step.
      const deadBandFailures: string[] = [];
      const targetEnd = lm.st2End + 100;
      let guard = 0;
      while (guard++ < 120) {
        const y = await page.evaluate(() => window.scrollY);
        if (y >= targetEnd) break;
        await page.mouse.wheel(0, 100);
        await page.waitForTimeout(90);
        if (y >= lm.pin1Dist - 200) {
          const sample = await page.evaluate(() => {
            const selectors = [
              "[data-proof-eyebrow]",
              "[data-proof-heading] > div",
              "[data-proof-card]",
              "[data-section='problem'] [data-ix='eyebrow']",
              "[data-section='problem'] h2 > div",
              "[data-section='problem'] [data-ix='lead']",
              "[data-section='problem'] [data-ix='large']",
            ];
            const boxes: { top: number; bottom: number }[] = [];
            for (const sel of selectors) {
              document.querySelectorAll(sel).forEach((el) => {
                const cs = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                if (
                  Number.parseFloat(cs.opacity) >= 0.5 &&
                  r.bottom > 0 &&
                  r.top < window.innerHeight &&
                  r.height > 0
                ) {
                  boxes.push({ top: r.top, bottom: r.bottom });
                }
              });
            }
            boxes.sort((a, b) => a.top - b.top);
            let maxGap = 0;
            for (let i = 1; i < boxes.length; i++) {
              maxGap = Math.max(maxGap, boxes[i].top - boxes[i - 1].bottom);
            }
            return { count: boxes.length, maxGap, y: window.scrollY };
          });
          if (sample.count === 0) {
            deadBandFailures.push(
              `no visible text at y=${Math.round(sample.y)}`,
            );
          } else if (sample.maxGap > size.height * 0.25) {
            // The proof-card-bottom -> problem-eyebrow boundary
            // whitespace measures ~164px at 1440x900 and ~200px at
            // 1918x972; a quarter-viewport threshold flags a
            // genuinely empty band, not designed section padding.
            deadBandFailures.push(
              `gap ${Math.round(sample.maxGap)}px at y=${Math.round(sample.y)}`,
            );
          }
        }
      }
      await settleAt(page, targetEnd);
      await page.waitForTimeout(400);
      const frames = (await page.evaluate(() => {
        const win = window as unknown as {
          __frames: unknown[];
          __logging: boolean;
        };
        win.__logging = false;
        return win.__frames;
      })) as {
        y: number;
        cx: number;
        cy: number;
        probTop: number;
        headerBottom: number;
        opacity: number;
        scale: number;
      }[];

      const inRange = frames.filter(
        (f) =>
          f.y >= lm.stageStart + 0.72 * lm.pin1Dist - 1 && f.y <= lm.st2End,
      );
      expect(inRange.length).toBeGreaterThan(30);

      const violations: string[] = [];
      const carouselStartY = lm.carouselStart;
      let prev: (typeof inRange)[number] | null = null;
      for (const f of inRange) {
        if (f.y >= lm.handoffStart) {
          // Hand-off + Problem view: centre on the right edge,
          // rising to the top-right corner under the header over
          // the hand-off, then fixed there through the intro
          // hold and the whole card carousel.
          if (Math.abs(f.cx - size.width) > 2) {
            violations.push(`cx=${f.cx} at y=${f.y}`);
          }
          if (f.cy < f.headerBottom - 2 || f.cy > size.height + 2) {
            violations.push(`cy=${f.cy} at y=${f.y}`);
          }
          if (f.y >= lm.handoffEnd && Math.abs(f.cy - f.headerBottom) > 4) {
            violations.push(`not fixed cy=${f.cy} at y=${f.y}`);
          }
          if (prev && f.y < lm.handoffEnd && f.cy > prev.cy + 2.5) {
            violations.push(`rise stall at y=${f.y}`);
          }
        } else if (Math.abs(f.cx - size.width) > 2) {
          violations.push(`cx=${f.cx} at y=${f.y}`);
        }
        if (f.opacity < 0.3) {
          violations.push(`opacity=${f.opacity} at y=${f.y}`);
        }
        if (prev) {
          const jump = Math.hypot(f.cx - prev.cx, f.cy - prev.cy);
          if (jump > 60) {
            violations.push(`jump=${jump} at y=${f.y}`);
          }
        }
        prev = f;
      }
      expect(violations.slice(0, 10)).toEqual([]);
      expect(deadBandFailures.slice(0, 10)).toEqual([]);

      // Arrival at the problem hold.
      await settleAt(page, lm.st2Start + lm.vh * 0.85);
      const problemHold = await reticleState(page);
      expect(Math.abs(problemHold.cx - size.width)).toBeLessThanOrEqual(2);
      expect(Math.abs(problemHold.cy - lm.headerH)).toBeLessThanOrEqual(2);
      expect(problemHold.opacity).toBeGreaterThanOrEqual(0.3);
      // Hold sizes are viewport-ratio sized now: the problem
      // hold scale is 2.0/2.2 of the proof hold scale at any width.
      const scaleRatio = problemHold.scale / proofHoldDown.scale;
      expect(scaleRatio).toBeGreaterThan(0.89);
      expect(scaleRatio).toBeLessThan(0.93);

      expect(errors).toEqual([]);

      // Reverse: back up through the holds; centres must match.
      await settleAt(page, lm.pin1Dist * 0.85);
      const proofHoldUp = await reticleState(page);
      expect(Math.abs(proofHoldUp.cx - proofHoldDown.cx)).toBeLessThanOrEqual(
        1,
      );
      expect(Math.abs(proofHoldUp.cy - proofHoldDown.cy)).toBeLessThanOrEqual(
        1,
      );
      expect(
        Math.abs(proofHoldUp.opacity - proofHoldDown.opacity),
      ).toBeLessThanOrEqual(0.02);

      await settleAt(page, 0);
      const heroHoldUp = await reticleState(page);
      expect(Math.abs(heroHoldUp.cx - heroHold.cx)).toBeLessThanOrEqual(1);
      expect(Math.abs(heroHoldUp.cy - heroHold.cy)).toBeLessThanOrEqual(1);
      expect(
        Math.abs(heroHoldUp.opacity - heroHold.opacity),
      ).toBeLessThanOrEqual(0.02);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow).toBe(false);
    });
  });
}

test.describe("proof eyebrow corner", () => {
  test.setTimeout(300000);
  for (const size of [
    { width: 1900, height: 970 },
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
  ]) {
    test(`eyebrow at top-left of proof hold at ${size.width}x${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await gotoStagedHome(page);
      const lm = await getLandmarks(page);

      const measure = () =>
        page.evaluate(() => {
          const r = (el: Element) => el.getBoundingClientRect();
          const eyebrow = r(document.querySelector("[data-proof-eyebrow]")!);
          const heading = r(document.querySelector("[data-proof-heading]")!);
          const cards = [...document.querySelectorAll("[data-proof-card]")].map(
            r,
          );
          const header = document.querySelector("header")!;
          const logo = r(document.querySelector("header a")!);
          const headerRect = r(header);
          return {
            eyebrow: {
              left: eyebrow.left,
              top: eyebrow.top,
              right: eyebrow.right,
              bottom: eyebrow.bottom,
            },
            heading: {
              left: heading.left,
              top: heading.top,
              right: heading.right,
              bottom: heading.bottom,
            },
            cards: cards.map((c) => ({
              left: c.left,
              top: c.top,
              right: c.right,
              bottom: c.bottom,
            })),
            logoLeft: logo.left,
            headerBottom: headerRect.bottom,
            headerTop: headerRect.top,
            opacity: Number.parseFloat(
              getComputedStyle(document.querySelector("[data-proof-eyebrow]")!)
                .opacity,
            ),
          };
        });

      // Hero hold: eyebrow hidden.
      const atHero = await measure();
      expect(atHero.opacity).toBe(0);

      await settleAt(page, lm.pin1Dist * 0.85);
      const atProof = await measure();
      expect(
        Math.abs(atProof.eyebrow.left - atProof.logoLeft),
      ).toBeLessThanOrEqual(2);
      const gapBelowHeader = atProof.eyebrow.top - atProof.headerBottom;
      expect(gapBelowHeader).toBeGreaterThanOrEqual(18);
      expect(gapBelowHeader).toBeLessThanOrEqual(30);

      const intersects = (
        a: { left: number; top: number; right: number; bottom: number },
        b: { left: number; top: number; right: number; bottom: number },
      ) =>
        a.left < b.right - 0.5 &&
        a.right > b.left + 0.5 &&
        a.top < b.bottom - 0.5 &&
        a.bottom > b.top + 0.5;
      expect(intersects(atProof.eyebrow, atProof.heading)).toBe(false);
      for (const card of atProof.cards) {
        expect(intersects(atProof.eyebrow, card)).toBe(false);
      }
      expect(atProof.eyebrow.top).toBeGreaterThanOrEqual(
        atProof.headerBottom - 0.5,
      );

      // Scroll to hero and back: same resting position.
      await settleAt(page, 0);
      await settleAt(page, lm.pin1Dist * 0.85);
      const backAtProof = await measure();
      expect(
        Math.abs(backAtProof.eyebrow.left - atProof.eyebrow.left),
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(backAtProof.eyebrow.top - atProof.eyebrow.top),
      ).toBeLessThanOrEqual(1);
    });
  }

  test("eyebrow in flow above H2 at 390px and with JS off", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "no-preference",
    });
    const page = await ctx.newPage();
    await page.goto("/", { waitUntil: "load" });
    await page.waitForTimeout(1500);
    const stagedMobile = await page.evaluate(() => {
      const eyebrow = document.querySelector(
        "[data-proof-eyebrow]",
      ) as HTMLElement;
      const heading = document.querySelector(
        "[data-proof-heading]",
      ) as HTMLElement;
      const e = eyebrow.getBoundingClientRect();
      const h = heading.getBoundingClientRect();
      return {
        position: getComputedStyle(eyebrow).position,
        eyebrowAbove: e.bottom <= h.top + 1,
        staged: document
          .querySelector("[data-hero-stage]")
          ?.classList.contains("is-staged"),
      };
    });
    expect(stagedMobile.staged).toBe(false);
    expect(stagedMobile.position).not.toBe("absolute");
    expect(stagedMobile.eyebrowAbove).toBe(true);
    await ctx.close();

    const noJs = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      javaScriptEnabled: false,
    });
    const page2 = await noJs.newPage();
    await page2.goto("/");
    const noJsInfo = await page2.evaluate(() => {
      const eyebrow = document.querySelector(
        "[data-proof-eyebrow]",
      ) as HTMLElement;
      const heading = document.querySelector(
        "[data-proof-heading]",
      ) as HTMLElement;
      const e = eyebrow.getBoundingClientRect();
      const h = heading.getBoundingClientRect();
      return {
        position: getComputedStyle(eyebrow).position,
        eyebrowAbove: e.bottom <= h.top + 1,
        staged: document
          .querySelector("[data-hero-stage]")
          ?.classList.contains("is-staged"),
      };
    });
    expect(noJsInfo.staged).toBe(false);
    expect(noJsInfo.position).not.toBe("absolute");
    expect(noJsInfo.eyebrowAbove).toBe(true);
    await noJs.close();
  });
});

for (const size of [
  { width: 1900, height: 970 },
  { width: 1440, height: 900 },
]) {
  test.describe(`reticle in solution section at ${size.width}x${size.height}`, () => {
    test.setTimeout(600000);

    test("fixed carousel centre, top-edge travel, solution hold, exit before section 04, reload, reverse", async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await gotoStagedHome(page);
      const lm = await getLandmarks(page);

      // Problem hold reference.
      await settleAt(page, lm.st2Start + lm.vh * 0.85);
      const problemHold = await reticleState(page);
      expect(Math.abs(problemHold.cx - size.width)).toBeLessThanOrEqual(2);
      expect(Math.abs(problemHold.cy - lm.headerH)).toBeLessThanOrEqual(2);

      // Fixed-centre sampling every 20px of scroll over the
      // carousel (intro hold end -> stage pin end): the centre
      // stays at the top-right corner just under the header.
      const samples: { y: number; cx: number; cy: number }[] = [];
      const travelStart = lm.carouselStart;
      const travelEnd = lm.st2End;
      for (let target = travelStart; target <= travelEnd; target += 20) {
        await settleAt(page, target);
        const s = await reticleState(page);
        samples.push({ y: s.y, cx: s.cx, cy: s.cy });
      }
      expect(samples.length).toBeGreaterThan(100);
      for (const s of samples) {
        expect(Math.abs(s.cx - size.width)).toBeLessThanOrEqual(1);
        expect(Math.abs(s.cy - lm.headerH)).toBeLessThanOrEqual(1);
      }
      await settleAt(page, travelEnd);
      const endState = await reticleState(page);
      expect(Math.abs(endState.cx - size.width)).toBeLessThanOrEqual(2);
      expect(Math.abs(endState.cy - lm.headerH)).toBeLessThanOrEqual(2);

      // Top-edge travel: after the last card the centre travels
      // along the top edge just under the header from right to
      // left, scrubbed with the background fade travel to the
      // solution hold. Sampled every 20px: y stays at the header
      // bottom, x decreases monotonically with no large jumps.
      const edgeSamples: { y: number; cx: number; cy: number }[] = [];
      const edgeStart = lm.st2End;
      const edgeEnd = lm.solutionAtHeader + 0.72 * lm.vh;
      for (let target = edgeStart; target <= edgeEnd; target += 20) {
        await settleAt(page, target);
        const s = await reticleState(page);
        edgeSamples.push({ y: s.y, cx: s.cx, cy: s.cy });
      }
      expect(edgeSamples.length).toBeGreaterThan(20);
      expect(Math.abs(edgeSamples[0].cx - size.width)).toBeLessThanOrEqual(2);
      const edgeLast = edgeSamples[edgeSamples.length - 1];
      expect(Math.abs(edgeLast.cx)).toBeLessThanOrEqual(2);
      expect(Math.abs(edgeLast.cy - lm.headerH)).toBeLessThanOrEqual(2);
      for (let i = 0; i < edgeSamples.length; i++) {
        expect(Math.abs(edgeSamples[i].cy - lm.headerH)).toBeLessThanOrEqual(2);
        if (i > 0) {
          expect(edgeSamples[i].cx).toBeLessThanOrEqual(
            edgeSamples[i - 1].cx + 2,
          );
          const jump = Math.hypot(
            edgeSamples[i].cx - edgeSamples[i - 1].cx,
            edgeSamples[i].cy - edgeSamples[i - 1].cy,
          );
          expect(jump).toBeLessThanOrEqual(size.width * 0.15);
        }
      }

      // Solution hold: top-left corner, sweep animating.
      await settleAt(page, lm.solutionAtHeader + 0.72 * lm.vh);
      const solHold1 = await reticleState(page);
      expect(Math.abs(solHold1.cx)).toBeLessThanOrEqual(2);
      expect(Math.abs(solHold1.cy - problemHold.cy)).toBeLessThanOrEqual(2);
      expect(solHold1.visibility).toBe("visible");
      expect(solHold1.opacity).toBeGreaterThanOrEqual(0.3);
      await page.waitForTimeout(200);
      const solHold2 = await reticleState(page);
      expect(solHold1.sweepAngle).not.toBeNull();
      expect(solHold2.sweepAngle).not.toBeNull();
      const sweepDelta = Math.abs(
        ((solHold2.sweepAngle! - solHold1.sweepAngle! + 540) % 360) - 180,
      );
      expect(sweepDelta).toBeGreaterThan(1);

      // Axe at the solution hold (reticle visible over the section).
      const axeResults = await new AxeBuilder({ page }).analyze();
      const serious = axeResults.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(serious.map((v) => v.id)).toEqual([]);
      const contrast = axeResults.violations.filter(
        (v) => v.id === "color-contrast",
      );
      expect(contrast).toEqual([]);

      // Exit: section 04 in view -> reticle hidden.
      const section04Top = await page.evaluate(() => {
        const el = document.querySelector(
          "[data-section='how-it-works']",
        ) as HTMLElement;
        return el.getBoundingClientRect().top + window.scrollY;
      });
      await settleAt(page, section04Top - lm.headerH + 200);
      const at04 = await reticleState(page);
      expect(at04.visibility === "hidden" || at04.opacity === 0).toBe(true);

      // Reload: manual restoration returns to HOLD A; scrolling back
      // to the solution hold reproduces the same centre.
      await page.reload({ waitUntil: "load" });
      await page.waitForFunction(
        () =>
          document
            .querySelector("[data-hero-stage]")
            ?.classList.contains("is-staged"),
        null,
        { timeout: 20000 },
      );
      await page.waitForTimeout(900);
      expect(await page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(2);
      const lm2 = await getLandmarks(page);
      await settleAt(page, lm2.solutionAtHeader + 0.72 * lm2.vh);
      const solHoldReloaded = await reticleState(page);
      expect(Math.abs(solHoldReloaded.cx - solHold1.cx)).toBeLessThanOrEqual(2);
      expect(Math.abs(solHoldReloaded.cy - solHold1.cy)).toBeLessThanOrEqual(2);

      // Reverse all the way: holds match the down-scroll values.
      await settleAt(page, lm2.st2Start + lm2.vh * 0.85);
      const problemHoldUp = await reticleState(page);
      expect(Math.abs(problemHoldUp.cx - problemHold.cx)).toBeLessThanOrEqual(
        2,
      );
      expect(Math.abs(problemHoldUp.cy - problemHold.cy)).toBeLessThanOrEqual(
        2,
      );
      await settleAt(page, 0);
      const heroUp = await reticleState(page);
      expect(Math.abs(heroUp.cx / size.width - 0.74)).toBeLessThan(0.15);

      expect(errors).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow).toBe(false);
    });
  });
}

test("reticle fallbacks: 768 short, 360, reduced motion keep reticle in hero only", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const cases = [
    { width: 768, height: 600, reducedMotion: "no-preference" as const },
    { width: 360, height: 800, reducedMotion: "no-preference" as const },
    { width: 1280, height: 720, reducedMotion: "reduce" as const },
  ];
  for (const c of cases) {
    const ctx = await browser.newContext({
      viewport: { width: c.width, height: c.height },
      reducedMotion: c.reducedMotion,
    });
    const page = await ctx.newPage();
    await page.goto("/", { waitUntil: "load" });
    await page.waitForTimeout(1800);
    const info = await page.evaluate(() => {
      const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
      const wrap = document.querySelector("[data-hero-bg]") as HTMLElement;
      return {
        staged: stage.classList.contains("is-staged"),
        fixedLayer: document.querySelector(".hero-stage__fixed-layer") !== null,
        wrapInsideHero:
          wrap.closest("[data-section='hero']") !== null &&
          wrap.closest(".hero-stage__fixed-layer") === null,
        pinSpacer:
          stage.parentElement?.classList.contains("pin-spacer") ?? false,
      };
    });
    expect(info.staged, `${c.width}x${c.height} ${c.reducedMotion}`).toBe(
      false,
    );
    expect(info.fixedLayer).toBe(false);
    expect(info.wrapInsideHero).toBe(true);
    expect(info.pinSpacer).toBe(false);
    await ctx.close();
  }
});

test("frame pacing under 4x CPU throttle during reticle travels", async ({
  page,
}) => {
  test.setTimeout(600000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoStagedHome(page);
  const lm = await getLandmarks(page);
  await settleAt(page, lm.pin1Dist * 0.85);

  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => {
    type F = { t: number; y: number };
    const win = window as unknown as { __pace: F[]; __pacing: boolean };
    win.__pace = [];
    win.__pacing = true;
    const loop = (t: number) => {
      if (!win.__pacing) return;
      win.__pace.push({ t, y: window.scrollY });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });

  // Proof hold -> problem hold -> solution hold, slow wheel.
  const endTarget = lm.solutionAtHeader + 100;
  let guard = 0;
  while (guard++ < 300) {
    const y = await page.evaluate(() => window.scrollY);
    if (y >= endTarget) break;
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(1500);
  const pace = await page.evaluate(() => {
    const win = window as unknown as {
      __pace: { t: number; y: number }[];
      __pacing: boolean;
    };
    win.__pacing = false;
    return win.__pace;
  });
  await client.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  const deltasFor = (from: number, to: number) => {
    const ds: number[] = [];
    for (let i = 1; i < pace.length; i++) {
      if (pace[i].y >= from && pace[i].y <= to)
        ds.push(pace[i].t - pace[i - 1].t);
    }
    ds.sort((a, b) => a - b);
    return {
      count: ds.length,
      p95: ds.length ? ds[Math.floor(ds.length * 0.95)] : 0,
      max: ds.length ? ds[ds.length - 1] : 0,
    };
  };
  const travel1 = deltasFor(lm.pin1Dist, lm.st2End);
  const travel2 = deltasFor(lm.st2End, lm.solutionAtHeader);
  expect(travel1.count).toBeGreaterThan(30);
  expect(travel2.count).toBeGreaterThan(30);
  expect(travel1.p95).toBeLessThanOrEqual(20);
  expect(travel1.max).toBeLessThanOrEqual(50);
  expect(travel2.p95).toBeLessThan(50);
});

// ---------------------------------------------------------------------
// Proof corner + cards clearance (bottom-right at every width).
// Ring radius is measured from the DOM (tick circle getBBox incl.
// stroke, scaled by the SVG rect; getBoundingClientRect on the
// rotating tick group inflates with rotation angle and is unusable).
// RATIO comes from the shared CSS custom properties.
// ---------------------------------------------------------------------

async function proofGeometry(page: Page) {
  return page.evaluate(() => {
    const wrap = document.querySelector("[data-hero-bg]") as HTMLElement;
    const svg = wrap.querySelector(".scope") as unknown as SVGSVGElement;
    const ticks = svg.querySelector(
      ".scope-ticks",
    ) as unknown as SVGCircleElement;
    const scale = svg.getBoundingClientRect().width / 600;
    const stroke = Number.parseFloat(getComputedStyle(ticks).strokeWidth) || 0;
    const R = (ticks.getBBox().width / 2 + stroke / 2) * scale;
    const wr = wrap.getBoundingClientRect();
    const cx = wr.x + wr.width / 2;
    const cy = wr.y + wr.height / 2;
    const cs = getComputedStyle(document.documentElement);
    const num = (n: string, f: number) => {
      const v = Number.parseFloat(cs.getPropertyValue(n));
      return Number.isFinite(v) && v !== 0 ? v : f;
    };
    const ratio =
      ((num("--reticle-ring-outer", 290) / 600) *
        num("--reticle-hero-size", 620) *
        num("--reticle-proof-scale", 2.2)) /
      num("--reticle-size-ref", 1900);
    const clearanceOf = (b: DOMRect) => {
      const nx = Math.max(b.x, Math.min(cx, b.x + b.width));
      const ny = Math.max(b.y, Math.min(cy, b.y + b.height));
      return Math.hypot(cx - nx, cy - ny) - R;
    };
    const rect = (el: Element | null) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return {
        x: b.x,
        y: b.y,
        w: b.width,
        h: b.height,
        right: b.x + b.width,
        bottom: b.y + b.height,
      };
    };
    const cards = [...document.querySelectorAll("[data-proof-card]")].map(
      (el) => {
        const b = el.getBoundingClientRect();
        return {
          ...rect(el)!,
          clearance: clearanceOf(b),
          corner: Math.hypot(cx - (b.x + b.width), cy - (b.y + b.height)) - R,
        };
      },
    );
    const bottom = cards[cards.length - 1];
    const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
    return {
      vw: document.documentElement.clientWidth,
      vh: window.innerHeight,
      cx,
      cy,
      R,
      ratio,
      flooredRadius: stage.style.getPropertyValue("--reticle-ring-radius"),
      logoLeft: rect(document.querySelector("header a"))?.x ?? 0,
      eyebrow: rect(document.querySelector("[data-proof-eyebrow]")),
      heading: rect(document.querySelector("[data-proof-heading]")),
      cards,
      bottomCornerClearance:
        Math.hypot(cx - bottom.right, cy - bottom.bottom) - R,
    };
  });
}

async function drawProofOverlay(page: Page) {
  await page.evaluate(() => {
    const wrap = document.querySelector("[data-hero-bg]") as HTMLElement;
    const svg = wrap.querySelector(".scope") as unknown as SVGSVGElement;
    const ticks = svg.querySelector(
      ".scope-ticks",
    ) as unknown as SVGCircleElement;
    const scale = svg.getBoundingClientRect().width / 600;
    const stroke = Number.parseFloat(getComputedStyle(ticks).strokeWidth) || 0;
    const R = (ticks.getBBox().width / 2 + stroke / 2) * scale;
    const wr = wrap.getBoundingClientRect();
    const cx = wr.x + wr.width / 2;
    const cy = wr.y + wr.height / 2;
    const mk = (radius: number, color: string, dash: string) => {
      const d = document.createElement("div");
      d.style.cssText = `position:fixed;left:${cx - radius}px;top:${cy - radius}px;width:${radius * 2}px;height:${radius * 2}px;border:2px ${dash} ${color};border-radius:50%;pointer-events:none;z-index:9999;`;
      document.body.appendChild(d);
    };
    mk(R, "#d00", "dashed");
    mk(R + 24, "#06c", "solid");
    const dot = document.createElement("div");
    dot.style.cssText = `position:fixed;left:${cx - 4}px;top:${cy - 4}px;width:8px;height:8px;background:#d00;border-radius:50%;z-index:9999;`;
    document.body.appendChild(dot);
  });
  await page.waitForTimeout(300);
}

const proofSizes = [
  { width: 1900, height: 970 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 948, height: 970 },
  { width: 768, height: 1024 },
];

for (const size of proofSizes) {
  test.describe(`proof corner and card clearance at ${size.width}x${size.height}`, () => {
    test("centre bottom-right, ring ratio, cards clear ring", async ({
      page,
    }) => {
      test.setTimeout(300000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await gotoStagedHome(page);
      const lm = await getLandmarks(page);
      await settleAt(page, lm.pin1Dist * 0.85);
      const g = await proofGeometry(page);

      // Centre on the bottom-right corner (within 2px).
      expect(Math.abs(g.cx - g.vw)).toBeLessThanOrEqual(2);
      expect(Math.abs(g.cy - g.vh)).toBeLessThanOrEqual(2);

      // Ring radius = RATIO x width (unless the 320px floor shrank it).
      const expectedR = g.flooredRadius
        ? Number.parseFloat(g.flooredRadius)
        : g.ratio * g.vw;
      expect(Math.abs(g.R - expectedR) / expectedR).toBeLessThanOrEqual(0.03);

      // Every card outside the clearance circle; each card's
      // bottom-right corner sits 24-30px outside the ring
      // (stepped along the arc). Report the three corner numbers.
      const minClearance = Math.min(...g.cards.map((c) => c.clearance));
      console.log(
        `${size.width}x${size.height} corner clearances top/mid/bottom ${g.cards
          .map((c) => c.corner.toFixed(1))
          .join(
            "/",
          )}px, min ${minClearance.toFixed(1)}px, R=${g.R.toFixed(1)}, floored=${g.flooredRadius || "no"}`,
      );
      for (const card of g.cards) {
        expect(card.clearance).toBeGreaterThanOrEqual(24);
        expect(card.corner).toBeGreaterThanOrEqual(24);
        // Upper cards can sit beyond the circle's vertical reach
        // at narrow widths: then the right-edge target clamps at
        // the right page padding and the corner is further out.
        const clampedAtRightPadding = card.right >= g.vw - g.logoLeft - 1;
        if (!clampedAtRightPadding) {
          expect(card.corner).toBeLessThanOrEqual(30);
        }
      }
      // Stepped shape: right edges strictly increase bottom -> top,
      // except where two cards both clamp at the right padding
      // (both beyond the circle's vertical reach, e.g. 768px).
      const atClamp = (right: number) => right >= g.vw - g.logoLeft - 1;
      expect(g.cards[2].right).toBeLessThanOrEqual(g.cards[1].right);
      expect(g.cards[1].right).toBeLessThanOrEqual(g.cards[0].right);
      if (!atClamp(g.cards[0].right))
        expect(g.cards[1].right).toBeLessThan(g.cards[0].right);
      if (!atClamp(g.cards[1].right))
        expect(g.cards[2].right).toBeLessThan(g.cards[1].right);
      // Same width for every card; none past the right page padding.
      expect(Math.abs(g.cards[0].w - g.cards[1].w)).toBeLessThanOrEqual(1);
      expect(Math.abs(g.cards[1].w - g.cards[2].w)).toBeLessThanOrEqual(1);
      for (const card of g.cards)
        expect(card.right).toBeLessThanOrEqual(g.vw - g.logoLeft + 1);

      // Left edge at or right of the header logo edge; no overlap
      // with eyebrow or H2 (cards sit below the heading in flow).
      for (const card of g.cards)
        expect(card.x).toBeGreaterThanOrEqual(g.logoLeft - 0.5);
      expect(g.cards[0].y).toBeGreaterThanOrEqual(g.heading!.bottom - 1);
      expect(g.eyebrow!.bottom).toBeLessThanOrEqual(g.cards[0].y);

      // Card width within the space available left of the ring.
      if (size.width === 948) {
        const gap = g.vh - g.cards[g.cards.length - 1].bottom;
        const dx24 = Math.sqrt(Math.max(0, (g.R + 24) ** 2 - gap * gap));
        const available = g.vw - dx24 - g.logoLeft;
        expect(g.cards[0].w).toBeGreaterThanOrEqual(320);
        expect(g.cards[0].w).toBeLessThanOrEqual(available + 1);
      }

      // No horizontal scroll.
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);

      // Debug-overlay screenshots at 1900, 1280 and 948 (overlay
      // is injected by the test only, never part of the page).
      if (size.width === 1900 || size.width === 1280 || size.width === 948) {
        await drawProofOverlay(page);
        mkdirSync("screenshots/proof-cards-after", { recursive: true });
        await page.screenshot({
          path: `screenshots/proof-cards-after/proof-${size.width}x${size.height}.png`,
        });
      }
    });

    test("axe passes at the proof hold", async ({ page }) => {
      test.setTimeout(300000);
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await gotoStagedHome(page);
      const lm = await getLandmarks(page);
      await settleAt(page, lm.pin1Dist * 0.85);
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(serious).toEqual([]);
    });
  });
}

for (const size of [
  { width: 948, height: 970 },
  { width: 1900, height: 970 },
]) {
  test(`centre travel sampling every 20px and hold symmetry at ${size.width}x${size.height}`, async ({
    page,
  }) => {
    test.setTimeout(600000);
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoStagedHome(page);
    const lm = await getLandmarks(page);
    const holdsDown = new Map<string, { cx: number; cy: number }>();
    const recordHold = async (name: string) => {
      const s = await reticleState(page);
      holdsDown.set(name, { cx: s.cx, cy: s.cy });
      return s;
    };

    await settleAt(page, lm.pin1Dist * 0.85);
    const proofDown = await recordHold("proof");
    expect(Math.abs(proofDown.cx - lm.vw)).toBeLessThanOrEqual(2);
    expect(Math.abs(proofDown.cy - lm.vh)).toBeLessThanOrEqual(2);
    await settleAt(page, lm.st2Start + lm.vh * 0.85);
    const problemDown = await recordHold("problem");
    expect(Math.abs(problemDown.cx - lm.vw)).toBeLessThanOrEqual(2);
    expect(Math.abs(problemDown.cy - lm.headerH)).toBeLessThanOrEqual(2);
    await settleAt(page, lm.solutionAtHeader + 0.72 * lm.vh);
    const solutionDown = await recordHold("solution");
    expect(Math.abs(solutionDown.cx)).toBeLessThanOrEqual(2);
    expect(Math.abs(solutionDown.cy - lm.headerH)).toBeLessThanOrEqual(2);

    // Continuous stepwise scroll down then up, sampling the
    // centre every 20px of scroll travel: no step may move the
    // centre by more than 15% of the viewport width.
    const maxStep = 0.15 * lm.vw;
    const stepTo = async (target: number) => {
      let prev = await reticleState(page);
      for (let guard = 0; guard < 900; guard++) {
        const y = await page.evaluate(() => window.scrollY);
        if (Math.abs(y - target) <= 1) break;
        await page.mouse.wheel(0, Math.sign(target - y) * 20);
        await page.waitForTimeout(35);
        const cur = await reticleState(page);
        const jump = Math.hypot(cur.cx - prev.cx, cur.cy - prev.cy);
        expect(jump).toBeLessThanOrEqual(maxStep);
        prev = cur;
      }
    };
    await settleAt(page, 0);
    await stepTo(lm.solutionAtHeader + 100);
    await stepTo(0);

    // Holds match on the way back up within 2px.
    await settleAt(page, lm.solutionAtHeader + 0.72 * lm.vh);
    const solutionUp = await reticleState(page);
    expect(
      Math.abs(solutionUp.cx - holdsDown.get("solution")!.cx),
    ).toBeLessThanOrEqual(2);
    expect(
      Math.abs(solutionUp.cy - holdsDown.get("solution")!.cy),
    ).toBeLessThanOrEqual(2);
    await settleAt(page, lm.st2Start + lm.vh * 0.85);
    const problemUp = await reticleState(page);
    expect(
      Math.abs(problemUp.cx - holdsDown.get("problem")!.cx),
    ).toBeLessThanOrEqual(2);
    expect(
      Math.abs(problemUp.cy - holdsDown.get("problem")!.cy),
    ).toBeLessThanOrEqual(2);
    await settleAt(page, lm.pin1Dist * 0.85);
    const proofUp = await reticleState(page);
    expect(
      Math.abs(proofUp.cx - holdsDown.get("proof")!.cx),
    ).toBeLessThanOrEqual(2);
    expect(
      Math.abs(proofUp.cy - holdsDown.get("proof")!.cy),
    ).toBeLessThanOrEqual(2);
  });
}

test("resize narrower keeps the proof corner bottom-right (regression)", async ({
  page,
}) => {
  test.setTimeout(300000);
  await page.setViewportSize({ width: 1900, height: 970 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoStagedHome(page);
  let lm = await getLandmarks(page);
  await settleAt(page, lm.pin1Dist * 0.85);
  let g = await proofGeometry(page);
  expect(Math.abs(g.cx - 1900)).toBeLessThanOrEqual(2);

  await page.setViewportSize({ width: 950, height: 970 });
  await page.waitForTimeout(2500);
  g = await proofGeometry(page);
  expect(Math.abs(g.cx - g.vw)).toBeLessThanOrEqual(2);
  expect(Math.abs(g.cy - g.vh)).toBeLessThanOrEqual(2);
  const expectedR = g.flooredRadius
    ? Number.parseFloat(g.flooredRadius)
    : g.ratio * g.vw;
  expect(Math.abs(g.R - expectedR) / expectedR).toBeLessThanOrEqual(0.03);
  for (const card of g.cards) expect(card.clearance).toBeGreaterThanOrEqual(24);

  await page.setViewportSize({ width: 1900, height: 970 });
  await page.waitForTimeout(2500);
  lm = await getLandmarks(page);
  await settleAt(page, lm.pin1Dist * 0.85);
  g = await proofGeometry(page);
  expect(Math.abs(g.cx - 1900)).toBeLessThanOrEqual(2);
  expect(Math.abs(g.cy - 970)).toBeLessThanOrEqual(2);
});

test("reload then scroll to proof gives the same state at 948px", async ({
  page,
}) => {
  test.setTimeout(300000);
  await page.setViewportSize({ width: 948, height: 970 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoStagedHome(page);
  let lm = await getLandmarks(page);
  await settleAt(page, lm.pin1Dist * 0.85);
  const before = await proofGeometry(page);

  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(
    () =>
      document
        .querySelector("[data-hero-stage]")
        ?.classList.contains("is-staged"),
    null,
    { timeout: 20000 },
  );
  await page.waitForTimeout(900);
  lm = await getLandmarks(page);
  await settleAt(page, lm.pin1Dist * 0.85);
  const after = await proofGeometry(page);
  expect(Math.abs(after.cx - before.cx)).toBeLessThanOrEqual(2);
  expect(Math.abs(after.cy - before.cy)).toBeLessThanOrEqual(2);
  expect(Math.abs(after.R - before.R)).toBeLessThanOrEqual(2);
  for (let i = 0; i < after.cards.length; i++) {
    expect(Math.abs(after.cards[i].x - before.cards[i].x)).toBeLessThanOrEqual(
      2,
    );
    expect(Math.abs(after.cards[i].w - before.cards[i].w)).toBeLessThanOrEqual(
      2,
    );
  }
});

test("390px: no reticle staging, cards full width in flow", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 800 },
    reducedMotion: "no-preference",
  });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForTimeout(2000);
  const state = await page.evaluate(() => {
    const stage = document.querySelector("[data-hero-stage]") as HTMLElement;
    const card = document.querySelector("[data-proof-card]") as HTMLElement;
    const eyebrow = document.querySelector(
      "[data-proof-eyebrow]",
    ) as HTMLElement;
    return {
      staged: stage.classList.contains("is-staged"),
      cardWidth: card.getBoundingClientRect().width,
      eyebrowPosition: getComputedStyle(eyebrow).position,
      overflow:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    };
  });
  expect(state.staged).toBe(false);
  expect(state.cardWidth).toBeGreaterThan(300);
  expect(state.eyebrowPosition).toBe("static");
  expect(state.overflow).toBeLessThanOrEqual(1);
  await ctx.close();
});

// ---------------------------------------------------------------------
// Part A: the section background layer crossfades proof (alt) ->
// problem (page) over that boundary's travel (st1.end -> problem
// hold start), opacity only, reversible. The old per-section proof
// layer scrolled off with the stage and cut to white; the fixed
// layer is sampled instead (see tests/section-scroll-system.spec.ts
// for every boundary).
// ---------------------------------------------------------------------

test("proof background fades slowly proof->problem and reverses", async ({
  page,
}) => {
  test.setTimeout(600000);
  await page.setViewportSize({ width: 1900, height: 970 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoStagedHome(page);
  const lm = await getLandmarks(page);
  const start = lm.handoffStart; // hand-off begins (proof hold ends)
  const end = lm.handoffEnd; // hand-off ends (problem hold begins)
  const range = end - start;
  const sampleOpacity = () =>
    page.evaluate(() => {
      const bg = document.querySelector(
        ".section-bg-layer__tone--alt",
      ) as HTMLElement;
      return Number.parseFloat(getComputedStyle(bg).opacity);
    });
  const stepSample = async (from: number, to: number) => {
    await settleAt(page, from);
    const samples: { y: number; op: number }[] = [];
    const dir = Math.sign(to - from);
    for (let y = from; dir > 0 ? y <= to : y >= to; y += dir * 20) {
      const target = dir > 0 ? Math.min(y, to) : Math.max(y, to);
      await wheelTo(page, target);
      await page.waitForTimeout(60);
      samples.push({ y: target, op: await sampleOpacity() });
    }
    return samples;
  };

  const down = await stepSample(start, end);
  expect(down.length).toBeGreaterThanOrEqual(30);
  for (let i = 1; i < down.length; i++) {
    expect(down[i].op).toBeLessThanOrEqual(down[i - 1].op + 0.001);
    expect(Math.abs(down[i].op - down[i - 1].op)).toBeLessThanOrEqual(0.1);
  }
  const atDown = (p: number) => {
    const target = start + p * range;
    let best = down[0];
    for (const s of down)
      if (Math.abs(s.y - target) < Math.abs(best.y - target)) best = s;
    return best.op;
  };
  // Reference curve: linear ramp over FADE_SHARE (0.35/0.42) of
  // the travel, alt 1 -> 0.
  const FADE_SHARE = 0.35 / 0.42;
  const expectedAt = (p: number) =>
    1 - Math.min(1, Math.max(0, p / FADE_SHARE));
  for (const p of [0.25, 0.75]) {
    expect(Math.abs(atDown(p) - expectedAt(p))).toBeLessThanOrEqual(0.15);
  }
  console.log(
    `proof bg opacity 25%=${atDown(0.25).toFixed(3)} 50%=${atDown(0.5).toFixed(3)} 75%=${atDown(0.75).toFixed(3)} samples=${down.length}`,
  );

  // Axe contrast at 25%, 50%, 75% of the travel.
  for (const p of [0.25, 0.5, 0.75]) {
    await settleAt(page, start + p * range);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(serious).toEqual([]);
  }

  const up = await stepSample(end, start);
  const atUp = (p: number) => {
    const target = start + p * range;
    let best = up[0];
    for (const s of up)
      if (Math.abs(s.y - target) < Math.abs(best.y - target)) best = s;
    return best.op;
  };
  for (const p of [0.25, 0.5, 0.75]) {
    expect(Math.abs(atUp(p) - atDown(p))).toBeLessThanOrEqual(0.03);
  }
});

// Part B: stepped card positions are identical down and up,
// and cards are hidden in the hero hold.
test("stepped cards match down/up within 1px, hidden at hero hold", async ({
  page,
}) => {
  test.setTimeout(300000);
  await page.setViewportSize({ width: 1900, height: 970 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoStagedHome(page);
  const lm = await getLandmarks(page);
  const cardRects = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("[data-proof-card]")].map((el) => {
        const b = el.getBoundingClientRect();
        return {
          x: b.x,
          right: b.x + b.width,
          y: b.y,
          opacity: getComputedStyle(el).opacity,
        };
      }),
    );

  await settleAt(page, lm.pin1Dist * 0.85);
  const down = await cardRects();
  await settleAt(page, 0);
  const atHero = await cardRects();
  for (const card of atHero) expect(Number(card.opacity)).toBe(0);
  await settleAt(page, lm.pin1Dist * 0.85);
  const up = await cardRects();
  for (let i = 0; i < down.length; i++) {
    expect(Math.abs(up[i].x - down[i].x)).toBeLessThanOrEqual(1);
    expect(Math.abs(up[i].right - down[i].right)).toBeLessThanOrEqual(1);
    expect(Math.abs(up[i].y - down[i].y)).toBeLessThanOrEqual(1);
  }
  // Stepped: bottom card leftmost, top card rightmost.
  expect(down[2].right).toBeLessThan(down[1].right);
  expect(down[1].right).toBeLessThan(down[0].right);
});
