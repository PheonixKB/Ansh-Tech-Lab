import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollSmoother } from "gsap/ScrollSmoother";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrollToPlugin, ScrollSmoother);

const EASE = "power2.out";
const stageQuery =
  "(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
const fallbackQuery =
  "(max-width: 767px) and (prefers-reduced-motion: no-preference), (max-height: 639px) and (prefers-reduced-motion: no-preference)";

function registerRefresh(): () => void {
  let active = true;
  const refresh = () => ScrollTrigger.refresh();

  window.addEventListener("resize", refresh);
  document.fonts.ready.then(() => {
    if (active) refresh();
  });

  return () => {
    active = false;
    window.removeEventListener("resize", refresh);
  };
}

function setupProofFallback(proof: HTMLElement): () => void {
  const targets = [
    proof.querySelector<HTMLElement>("[data-proof-eyebrow]"),
    proof.querySelector<HTMLElement>("[data-proof-heading]"),
    ...proof.querySelectorAll<HTMLElement>("[data-proof-card]"),
  ].filter((target): target is HTMLElement => target !== null);
  const context = gsap.context(() => {
    gsap.fromTo(
      targets,
      { autoAlpha: 0, y: 32 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.12,
        ease: EASE,
        clearProps: "transform,opacity,visibility",
        scrollTrigger: {
          trigger: proof,
          start: "top 80%",
          once: true,
        },
      },
    );
  }, proof);
  const removeRefresh = registerRefresh();

  return () => {
    context.revert();
    removeRefresh();
  };
}

const mm = gsap.matchMedia();

mm.add(stageQuery, () => {
  const stage = document.querySelector<HTMLElement>("[data-hero-stage]");
  const hero = stage?.querySelector<HTMLElement>("[data-section='hero']");
  const proof = stage?.querySelector<HTMLElement>(
    "[data-section='social-proof']",
  );
  const problem = document.querySelector<HTMLElement>(
    "[data-section='problem']",
  );
  const solutionSection = document.querySelector<HTMLElement>(
    "[data-section='solution']",
  );
  const howSection = document.querySelector<HTMLElement>(
    "[data-section='how-it-works']",
  );
  const partnersSection = document.querySelector<HTMLElement>(
    "[data-section='partners']",
  );
  const faqSection = document.querySelector<HTMLElement>(
    "[data-section='faq']",
  );
  const ctaSection = document.querySelector<HTMLElement>(
    '[data-section="cta"]',
  );
  const reticleWrapper = stage?.querySelector<HTMLElement>("[data-hero-bg]");
  const reticle = reticleWrapper?.querySelector<HTMLElement>(".scope");
  const header = document.querySelector<HTMLElement>("header");

  if (
    !stage ||
    !hero ||
    !proof ||
    !problem ||
    !solutionSection ||
    !howSection ||
    !partnersSection ||
    !faqSection ||
    !ctaSection ||
    !reticleWrapper ||
    !reticle ||
    !header
  ) {
    return;
  }

  const heroText = gsap.utils.toArray<HTMLElement>(
    stage.querySelectorAll("[data-hero-fade]"),
  );
  const proofEyebrow = proof.querySelector<HTMLElement>("[data-proof-eyebrow]");
  const proofHeading = proof.querySelector<HTMLElement>("[data-proof-heading]");
  const proofCards = gsap.utils.toArray<HTMLElement>(
    proof.querySelectorAll("[data-proof-card]"),
  );
  const proofBackground = proof.querySelector<HTMLElement>("[data-proof-bg]");
  const problemEyebrow = problem.querySelector<HTMLElement>(
    "[data-ix='eyebrow']",
  );
  const problemHeading = problem.querySelector<HTMLElement>("h2");
  const problemLead = problem.querySelector<HTMLElement>("[data-ix='lead']");
  const problemCards = gsap.utils.toArray<HTMLElement>(
    problem.querySelectorAll("[data-ix='large']"),
  );
  const problemViewport = problem.querySelector<HTMLElement>(
    ".challenge-viewport",
  );
  const problemStack = problem.querySelector<HTMLElement>(".challenge-stack");
  const solutionEyebrow = solutionSection.querySelector<HTMLElement>(
    "[data-ix='eyebrow']",
  );
  const solutionHeading = solutionSection.querySelector<HTMLElement>("h2");
  const solutionLead =
    solutionSection.querySelector<HTMLElement>("[data-ix='lead']");
  const solutionCards = gsap.utils.toArray<HTMLElement>(
    solutionSection.querySelectorAll("[data-ix='large']"),
  );
  const solutionViewport =
    solutionSection.querySelector<HTMLElement>(".solution-viewport");
  const solutionStack =
    solutionSection.querySelector<HTMLElement>(".solution-stack");

  if (
    !proofEyebrow ||
    !proofHeading ||
    !proofBackground ||
    !problemEyebrow ||
    !problemHeading ||
    !problemLead ||
    !problemViewport ||
    !problemStack ||
    !solutionEyebrow ||
    !solutionHeading ||
    !solutionLead ||
    !solutionViewport ||
    !solutionStack
  ) {
    return;
  }

  // ------------------------------------------------------------
  // Synchronous pre-build state (runs at module execution, before
  // the deferred build below). A refresh must always start at
  // scroll 0 on the clean hero (HOLD A): stop the browser from
  // restoring a mid-pin scroll position, jump to the top without
  // the CSS smooth-scroll sweep, and hide the staged sections
  // behind a class so no other state can flash before the build.
  // The generic reveal below checks problem.is-staged, so mark
  // the problem section now or it would create competing tweens.
  // ------------------------------------------------------------
  const previousScrollBehavior = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = "auto";
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  ScrollTrigger.clearScrollMemory();
  window.scrollTo(0, 0);
  stage.classList.add("is-prestaged");
  problem.classList.add("is-staged");
  // Sections that may gain a pinned hold + scrubbed reveal below.
  // Marking them now makes the generic reveal skip them (it runs
  // at module evaluation, before the deferred build measures fit);
  // the build gives each one its own reveal whether pinned or not.
  const holdSections = [
    solutionSection,
    howSection,
    partnersSection,
    faqSection,
  ];
  holdSections.forEach((section) => section.classList.add("is-staged"));

  let active = true;
  let builtCleanup: (() => void) | undefined;
  let smoother: ScrollSmoother | null = null;

  interface StageMetrics {
    headerHeight: number;
    reticleSize: number;
    startCx: number;
    startCy: number;
    ringRadiusPx: number;
    proofScale: number;
    problemScale: number;
  }

  // Pure function of layout boxes that never move with scroll or
  // transforms (header height, hero width/height). The reticle's
  // HOLD A centre in viewport coordinates: horizontally from the
  // CSS right offset, vertically the centre of the hero area below
  // the header. Recomputed after every ScrollTrigger refresh
  // settles (syncReticleGeometry) so function-based tween values
  // never use stale measurements. Measuring at refreshInit is
  // too early: during a width resize it reads the pre-resize
  // layout, and invalidateOnRefresh then caches end values
  // computed from that stale rect (the reticle ended up at the
  // bottom-left corner after a resize to a narrower window).
  // WP5: Author wrapper at LARGEST size (proof size = 2.2x hero size)
  // to avoid re-rasterization. Hero start scale = 1/2.2 ≈ 0.45.
  // Reticle geometry lives in CSS custom properties (global.css
  // :root): single source shared with the staged proof-cards CSS.
  const cssVars = getComputedStyle(document.documentElement);
  const cssNumber = (name: string, fallback: number): number => {
    const value = Number.parseFloat(cssVars.getPropertyValue(name));
    return Number.isFinite(value) && value !== 0 ? value : fallback;
  };
  const PROOF_SCALE_MAX = cssNumber("--reticle-proof-scale", 2.2);
  const PROBLEM_SCALE_VISUAL = cssNumber("--reticle-problem-scale", 2);
  const HERO_RETICLE_SIZE = cssNumber("--reticle-hero-size", 620);
  const PROOF_RETICLE_SIZE = HERO_RETICLE_SIZE * PROOF_SCALE_MAX; // 1364
  const RING_OUTER_UNITS = cssNumber("--reticle-ring-outer", 290);
  const SIZE_REF_PX = cssNumber("--reticle-size-ref", 1900);
  const RING_CLEARANCE_PX = cssNumber("--reticle-clearance", 24);
  // Problem carousel rest gap (one spacing step, 1rem): at rest the
  // first slot sits this far below the clip top. Exiting cards
  // still clip AT the clip top (the header's bottom edge at BIG),
  // not at the rest gap. The same step is the bottom margin when
  // counting visible slots (S): the last slot's bottom edge must
  // end at least this far above the viewport bottom.
  const CHALLENGE_REST_GAP_PX = cssNumber("--challenge-rest-gap", 16);
  // Snap a CSS pixel value to whole device pixels, so 1px card
  // borders stay 1px instead of anti-aliasing across two pixels
  // at fractional positions (47vw columns, arc x from sqrt).
  const snapPx = (value: number): number => {
    const dpr = window.devicePixelRatio || 1;
    return Math.round(value * dpr) / dpr;
  };

  // The stage corner the reticle centre travels to at the proof
  // hold. One constant for every width: flip it here and the
  // hero -> proof travel follows (the cards CSS clearance is
  // derived for bottom-right; see syncProofCards).
  const PROOF_CORNER = "bottom-right";
  type CornerName = "bottom-right" | "bottom-left" | "top-right" | "top-left";

  const measureMetrics = (): StageMetrics => {
    const headerHeight = header.getBoundingClientRect().height;
    const heroRect = hero.getBoundingClientRect();
    const reticleSize = PROOF_RETICLE_SIZE;
    // Compute visual center X to match hero reticle CSS position:
    // Hero reticle: width 620px, right: -120px (<1280) or right: 2% (>=1280), top: 50%
    // Visual center = hero right edge + 120 - 310 = hero right - 190 (<1280)
    // Visual center = hero right edge - heroWidth*0.02 - 310 (>=1280)
    const heroReticleHalf = HERO_RETICLE_SIZE / 2; // 310
    const visualCenterX =
      window.innerWidth >= 1280
        ? heroRect.right - heroRect.width * 0.02 - heroReticleHalf
        : heroRect.right + 120 - heroReticleHalf;
    // Vertical center: hero reticle at top: 50% (translate: 0 -50%)
    // So center is at headerHeight + heroRect.height / 2
    // Hold sizes follow the viewport: the outer ring radius at
    // the proof/problem/solution holds is RATIO x viewport width
    // (the value at SIZE_REF_PX). The hero size is unchanged.
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const ringRadiusPx =
      (RING_OUTER_UNITS / 600) * reticleSize * (vw / SIZE_REF_PX);
    const proofScale = (ringRadiusPx * 600) / (RING_OUTER_UNITS * reticleSize);
    return {
      headerHeight,
      reticleSize,
      startCx: visualCenterX,
      startCy: headerHeight + heroRect.height / 2,
      ringRadiusPx,
      proofScale,
      problemScale: proofScale * (PROBLEM_SCALE_VISUAL / PROOF_SCALE_MAX),
    };
  };

  let metrics = measureMetrics();

  // Viewport-coordinate point of a stage corner. Width is the
  // layout viewport width (clientWidth: the stage right edge,
  // scrollbar excluded); height is innerHeight (the stage bottom
  // at the proof hold, 100svh below the header bottom).
  const cornerPoint = (corner: CornerName) => ({
    x: corner.endsWith("right")
      ? document.documentElement.clientWidth || window.innerWidth
      : 0,
    y: corner.startsWith("bottom") ? window.innerHeight : metrics.headerHeight,
  });

  const placeReticleWrapper = () => {
    reticleWrapper.style.width = `${metrics.reticleSize}px`;
    reticleWrapper.style.height = `${metrics.reticleSize}px`;
    reticleWrapper.style.left = `${metrics.startCx - metrics.reticleSize / 2}px`;
    reticleWrapper.style.top = `${metrics.startCy - metrics.reticleSize / 2}px`;
  };

  const clearReticleWrapperStyles = () => {
    reticleWrapper.style.width = "";
    reticleWrapper.style.height = "";
    reticleWrapper.style.left = "";
    reticleWrapper.style.top = "";
  };

  // Extra cleanups registered during the build (ticker, listeners).
  const extraCleanups: (() => void)[] = [];

  // Sections after Problem that may gain a pinned hold (Solution,
  // How it works, FAQ, CTA), in page order, with the tone of their
  // background for the section background layer. A hold is created
  // only when the section's content fits the viewport below the
  // header (measured in build); unpinned sections just scroll.
  interface HoldStage {
    el: HTMLElement;
    toneAlt: boolean;
    fits: boolean;
    pin: ScrollTrigger | null;
    tl: gsap.core.Timeline | null;
    // Optional custom pin end (a ScrollTrigger end string, or a
    // function returning one). When set, overrides SECTION_HOLD_END
    // for this stage.
    pinEnd?: string | (() => string);
  }
  const holdStages: HoldStage[] = [
    {
      el: solutionSection,
      toneAlt: true,
      fits: false,
      pin: null,
      tl: null,
      // Solution pin: lead-in + one step per card + lead-out.
      // The end string is a function of viewport height and card
      // count, resolved at refresh time.
      pinEnd: () =>
        `+=${
          (SOLUTION_LEAD_IN_VH +
            SOLUTION_STEP_VH * solutionCards.length +
            SOLUTION_LEAD_OUT_VH) *
          window.innerHeight
        }px`,
    },
    { el: howSection, toneAlt: false, fits: false, pin: null, tl: null },
    { el: partnersSection, toneAlt: true, fits: false, pin: null, tl: null },
    { el: faqSection, toneAlt: false, fits: false, pin: null, tl: null },
  ];
  const pinnedByEl = new Map<HTMLElement, HoldStage>();
  const holdSplits: SplitText[] = [];
  // Reference fade (hero -> proof), measured from the original
  // proof-background tween: opacity is a linear ramp over pin-1
  // progress 0.30-0.65, while the travel (proof-in) spans
  // 0.30-0.72. FADE_SHARE is that ramp as a share of one boundary's
  // travel; FADE_EASE is the identity (the reference uses a plain
  // linear clamp). Reused for every section boundary.
  const FADE_SHARE = 0.35 / 0.42;
  const FADE_EASE = (t: number) => t;
  // Hold length for section pins, same constant as pin 2 (Problem).
  const SECTION_HOLD_END = "+=100%";
  // ---- Card pace (Challenge + Solution) ----------------------
  // UNITS: every value below is a multiple of the viewport height
  // (0.5 = half a screen of scrolling, 1 = one full screen). Do NOT
  // enter percentages or "vh" numbers here: 22 means 22 screens.
  //   step     scroll for the belt to advance ONE card (one pitch).
  //            Card speed ratio = card pitch / (step * viewport
  //            height); smaller step = faster cards.
  //   intro    Challenge: hold with the heading and no card moving,
  //            after the proof -> Problem hand-off.
  //   leadIn   Solution: in-pin hold before the first card steps.
  //   leadOut  Solution: hold after the last card has left.
  const PACE_PRESETS = {
    brisk: { step: 0.14, intro: 0.3, leadIn: 0.2, leadOut: 0.15 },
    balanced: { step: 0.22, intro: 0.4, leadIn: 0.3, leadOut: 0.2 },
    relaxed: { step: 0.35, intro: 0.6, leadIn: 0.45, leadOut: 0.3 },
  } as const;
  type PaceName = keyof typeof PACE_PRESETS;
  const DEFAULT_PACE: PaceName = "balanced";
  // Dev-only switch: ?pace=brisk|balanced|relaxed. The DEV guard is
  // a build-time constant, so production bundles drop this branch.
  const resolvePace = (): PaceName => {
    if (import.meta.env.DEV) {
      const q = new URLSearchParams(window.location.search).get("pace");
      if (q && q in PACE_PRESETS) return q as PaceName;
    }
    return DEFAULT_PACE;
  };
  const PACE = PACE_PRESETS[resolvePace()];
  // Per-section overrides (leave equal to PACE to share one pace).
  const CHALLENGE_STEP_VH = PACE.step;
  const SOLUTION_STEP_VH = PACE.step;
  // Solution: in-pin lead-in and lead-out holds (viewport heights).
  const SOLUTION_LEAD_IN_VH = PACE.leadIn;
  const SOLUTION_LEAD_OUT_VH = PACE.leadOut;
  // Solution pin: where the carousel starts, as a share of the pin
  // length. Other holds keep the reference 0.72; Solution derives it
  // from the lead-in so the cards begin stepping right after it.
  const SOLUTION_HOLD_FRAC = () =>
    SOLUTION_LEAD_IN_VH /
    (SOLUTION_LEAD_IN_VH +
      SOLUTION_STEP_VH * solutionCards.length +
      SOLUTION_LEAD_OUT_VH);
  const holdFracOf = (el: HTMLElement) =>
    el === solutionSection ? SOLUTION_HOLD_FRAC() : 0.72;
  // One pinned stage (pin 1) carries hero -> proof -> Problem.
  // Its scroll length, in viewport heights: the original 4.5vh
  // hero/proof travel (BASE_PIN_VH) plus the in-place proof ->
  // Problem hand-off (HANDOFF_VH, starting 4.5vh into the pin),
  // plus a 1vh Problem intro hold (INTRO_VH, the original
  // SECTION_HOLD_END length), plus one carousel step per card.
  // The hand-off is scrubbed over exactly HANDOFF_VH of scroll:
  // proof swipes up and out (0-45%), Problem swipes up into view
  // (35-100% of the hand-off timeline), the reticle centre rises
  // the right edge to the top-right corner under the header, and
  // the background crossfades with the reference fade.
  const HANDOFF_VH = 1;
  const INTRO_VH = PACE.intro;
  const BASE_PIN_VH = 4.5;

  const build = () => {
    if (!active) return;

    // The deferred build must still start from scroll 0.
    window.scrollTo(0, 0);
    metrics = measureMetrics();
    document.documentElement.style.setProperty(
      "--hero-header-height",
      `${metrics.headerHeight}px`,
    );

    // Natural reticle opacity in the unstaged hero (0.8 at >=768px),
    // read before the wrapper moves into the fixed layer. The
    // wrapper carries opacity from here; the SVG is opacity 1 in
    // the fixed layer so the effective value matches unstaged.
    const reticleOpacity =
      Number.parseFloat(getComputedStyle(reticle).opacity) || 0.8;

    // Create ScrollSmoother BEFORE any ScrollTrigger (WP1)
    // Wrapper structure: #smooth-wrapper > #smooth-content > page content
    // Header and fixed reticle layer stay OUTSIDE the wrapper
    const smoothWrapper = document.createElement("div");
    smoothWrapper.id = "smooth-wrapper";
    const smoothContent = document.createElement("div");
    smoothContent.id = "smooth-content";

    // Move all content after header into smooth-content
    const main = document.querySelector("main");
    if (main) {
      // Wrap main's children
      while (main.firstChild) {
        smoothContent.appendChild(main.firstChild);
      }
      main.appendChild(smoothWrapper);
      smoothWrapper.appendChild(smoothContent);
    }

    // Add class to html for scroll-behavior: auto
    document.documentElement.classList.add("has-smooth-scroll");
    // Add class to header for backdrop-filter removal
    header.classList.add("is-staged-active");

    smoother = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      smooth: 0.3,
      effects: false,
      smoothTouch: false,
      normalizeScroll: true,
      ignoreMobileResize: true,
    });

    // Handle in-page anchor navigation with ScrollSmoother (WP1).
    // A link to a pinned section lands at its hold start (the pin
    // ScrollTrigger's start), not mid-spacer.
    const handleAnchorClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (target) {
        event.preventDefault();
        // Pinned target: numeric destination at the pin's start
        // (plus one header height: ScrollToPlugin applies the
        // page scroll-padding on top, which would otherwise
        // land one header short of the hold). Element-based
        // otherwise.
        const stage = pinnedByEl.get(target as HTMLElement);
        if (stage?.pin) {
          smoother?.scrollTo(stage.pin.start + metrics.headerHeight, true);
        } else {
          smoother?.scrollTo(target, true, `top top+=${metrics.headerHeight}`);
        }
        history.pushState(null, "", href);
      }
    };
    document.addEventListener("click", handleAnchorClick);
    extraCleanups.push(() =>
      document.removeEventListener("click", handleAnchorClick),
    );

    // Keyboard focus moving into a pinned section scrolls to that
    // section's hold start, so focus never sits on content that is
    // off-screen or still hidden before its reveal. Inside the
    // pin range the page is already at the hold: do nothing.
    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      const section = target.closest<HTMLElement>("[data-section]");
      if (!section) return;
      const stage = pinnedByEl.get(section);
      if (!stage?.pin) return;
      const y = window.scrollY;
      if (y >= stage.pin.start && y <= stage.pin.end) return;
      // Deferred one frame: the browser's own scroll-into-view
      // for the focused element (and ScrollSmoother's focus
      // handling) runs first; measuring the section during that
      // lands short. The numeric destination compensates the
      // scroll-padding ScrollToPlugin applies on top of it. The
      // smooth scroll drops focus to <body> while animating, so
      // focus is restored to the target on completion.
      const pinStart = stage.pin.start;
      requestAnimationFrame(() => {
        const tween = smoother?.scrollTo(
          pinStart + metrics.headerHeight,
          true,
        ) as gsap.core.Tween | undefined;
        tween?.eventCallback("onComplete", () => {
          if (document.activeElement !== target) {
            target.focus({ preventScroll: true });
          }
        });
      });
    };
    document.addEventListener("focusin", handleFocusIn);
    extraCleanups.push(() =>
      document.removeEventListener("focusin", handleFocusIn),
    );

    // Fixed layer holding the reticle for the whole transition.
    const fixedLayer = document.createElement("div");
    fixedLayer.className = "hero-stage__fixed-layer";
    document.body.appendChild(fixedLayer);
    fixedLayer.appendChild(reticleWrapper);
    placeReticleWrapper();

    stage.classList.add("is-staged");

    // Verify all proof elements fit within the stage.
    const stageBounds = stage.getBoundingClientRect();
    const proofElements = [
      proofEyebrow,
      proofHeading,
      ...proofCards,
      problemEyebrow,
      problemHeading,
      problemLead,
    ];
    const fits = proofElements.every((element) => {
      const bounds = element.getBoundingClientRect();
      return (
        bounds.top >= stageBounds.top - 1 &&
        bounds.bottom <= stageBounds.bottom + 1
      );
    });

    if (!fits) {
      clearReticleWrapperStyles();
      fixedLayer.removeChild(reticleWrapper);
      stage.appendChild(reticleWrapper);
      fixedLayer.remove();
      stage.classList.remove("is-staged", "is-prestaged");
      problem.classList.remove("is-staged");
      holdSections.forEach((section) => section.classList.remove("is-staged"));
      document.documentElement.style.removeProperty("--hero-header-height");
      smoother?.kill();
      smoother = null;
      // Restore DOM structure
      if (main && smoothContent) {
        while (smoothContent.firstChild) {
          main.appendChild(smoothContent.firstChild);
        }
        smoothWrapper.remove();
      }
      const fallbackCleanup = setupProofFallback(proof);
      builtCleanup = () => {
        fallbackCleanup();
      };
      ScrollTrigger.refresh();
      return;
    }

    // Fixed section background layer (outside #smooth-content,
    // like the reticle layer): page tone below, alt tone above,
    // crossfaded by opacity only, scrubbed with scroll below.
    const bgLayer = document.createElement("div");
    bgLayer.className = "section-bg-layer";
    bgLayer.setAttribute("aria-hidden", "true");
    const pageTone = document.createElement("div");
    pageTone.className = "section-bg-layer__tone section-bg-layer__tone--page";
    const altToneEl = document.createElement("div");
    altToneEl.className = "section-bg-layer__tone section-bg-layer__tone--alt";
    bgLayer.appendChild(pageTone);
    bgLayer.appendChild(altToneEl);
    document.body.appendChild(bgLayer);

    // Fit rule for the new holds: pin a section only if its content
    // height is at most the viewport height minus the header. The
    // sections carry a min-height of exactly that size, so content
    // height is measured with the min-height temporarily removed.
    // FAQ worst case: the tallest single answer open. When FAQ is
    // pinned its min-height is raised to reserve that worst case,
    // so opening/closing an answer never changes the layout.
    const contentHeightOf = (el: HTMLElement): number => {
      const previous = el.style.minHeight;
      el.style.minHeight = "0px";
      const height = el.offsetHeight;
      el.style.minHeight = previous;
      return height;
    };
    holdStages.forEach((stage) => {
      const limit = window.innerHeight - metrics.headerHeight;
      if (stage.el === faqSection) {
        const details = [...faqSection.querySelectorAll("details")];
        const wasOpen = details.map((item) => item.open);
        let worst = 0;
        details.forEach((item) => {
          details.forEach((other) => {
            other.open = false;
          });
          item.open = true;
          worst = Math.max(worst, contentHeightOf(faqSection));
        });
        details.forEach((item, index) => {
          item.open = wasOpen[index];
        });
        stage.fits = worst <= limit + 1;
        if (stage.fits) {
          faqSection.style.minHeight = `${Math.max(worst, limit)}px`;
        }
      } else {
        stage.fits = contentHeightOf(stage.el) <= limit + 1;
      }
    });

    const proofSplit = SplitText.create(proofHeading, {
      type: "words",
      mask: "words",
      aria: "auto",
    });
    const proofWords = proofSplit.words as HTMLElement[];
    const problemSplit = SplitText.create(problemHeading, {
      type: "words",
      mask: "words",
      aria: "auto",
    });
    const problemWords = problemSplit.words as HTMLElement[];
    // Eyebrows are <p> generics: aria-label is prohibited on them
    // (axe aria-prohibited-attr), so their word splits use
    // aria "none" — the text stays in the DOM in reading order.
    // Headings keep aria "auto" (label on the heading element).
    const proofEyebrowSplit = SplitText.create(proofEyebrow, {
      type: "words",
      mask: "words",
      aria: "none",
    });
    const proofEyebrowWords = proofEyebrowSplit.words as HTMLElement[];
    const problemEyebrowSplit = SplitText.create(problemEyebrow, {
      type: "words",
      mask: "words",
      aria: "none",
    });
    const problemEyebrowWords = problemEyebrowSplit.words as HTMLElement[];

    // Line reveals (lead paragraphs, card body text): SplitText
    // lines with masks; autoSplit re-splits on resize and font
    // load (loadingdone), and the onSplit timeline is the stored
    // animation SplitText restores after every re-split. The
    // governing render seeks these sub-timelines as pure
    // functions of the governing progress, so reveals scrub and
    // reverse exactly. One owner per element: the lead and card
    // texts are only animated here, never by tl1/tl2 directly.
    interface LineReveal {
      anim: gsap.core.Timeline | null;
    }
    const noLineReveal: LineReveal = { anim: null };
    const lineSplits: SplitText[] = [];
    const makeLineReveal = (el: HTMLElement, ariaAuto: boolean): LineReveal => {
      const reveal: LineReveal = { anim: null };
      lineSplits.push(
        SplitText.create(el, {
          type: "lines",
          mask: "lines",
          // Paragraphs are generics (aria-label prohibited);
          // headings keep aria "auto".
          aria: ariaAuto ? "auto" : "none",
          autoSplit: true,
          onSplit(self) {
            const tl = gsap.timeline({ paused: true });
            tl.fromTo(
              self.lines as HTMLElement[],
              { yPercent: 115, autoAlpha: 0 },
              {
                yPercent: 0,
                autoAlpha: 1,
                duration: 0.6,
                ease: "none",
                stagger: 0.1,
              },
              0,
            );
            reveal.anim = tl;
            return tl;
          },
        }),
      );
      return reveal;
    };
    const problemLeadReveal: LineReveal = problemLead
      ? makeLineReveal(problemLead, false)
      : noLineReveal;
    const proofCardReveals = proofCards.map((card) => {
      const title = card.querySelector<HTMLElement>("h2");
      const body = card.querySelector<HTMLElement>("p");
      return {
        title: title ? makeLineReveal(title, true) : noLineReveal,
        body: body ? makeLineReveal(body, false) : noLineReveal,
      };
    });
    // Problem card titles are flex links: splitting them into
    // word spans would make each word a flex item. The title
    // reveals as one unit inside the card (the ticker owns
    // it); the sentence lines use masked line reveals.
    const problemCardReveals = problemCards.map((card) => {
      const title = card.querySelector<HTMLElement>("a");
      const body = card.querySelector<HTMLElement>("p");
      return {
        title,
        body: body ? makeLineReveal(body, false) : noLineReveal,
      };
    });
    // Solution card reveals (mirrored from Problem): titles are
    // flex links, body text uses masked line reveals.
    const solutionCardReveals = solutionCards.map((card) => {
      const title = card.querySelector<HTMLElement>("a");
      const body = card.querySelector<HTMLElement>(".note__body");
      return {
        title,
        body: body ? makeLineReveal(body, false) : noLineReveal,
      };
    });
    // Solution eyebrow, heading and lead are revealed by the hold
    // timeline (buildHoldTimeline), which fades the elements and the
    // heading words itself. No separate masked splits: nothing else
    // would ever reveal them.

    // The two timelines share targets (proof elements, reticle).
    // They are therefore NOT attached to ScrollTriggers: a
    // scrubbed ScrollTrigger seeks its timeline to progress 0 on
    // creation and on every refresh, which would paint pin 2's
    // proof-visible start state over pin 1. Instead, pin-only
    // ScrollTriggers report progress in onUpdate and only the
    // governing timeline is ever seeked (see syncTimelines).
    let tl1: gsap.core.Timeline | null = null;
    let tl2: gsap.core.Timeline | null = null;
    let st1: ScrollTrigger | null = null;

    // Render a timeline at an exact progress by setting every
    // tween explicitly. A plain timeline seek does not re-render
    // tweens ahead of the playhead, so whichever timeline
    // rendered a shared target last would otherwise win — the
    // source of the reverse-scroll leaks. Setting each tween's
    // local progress makes the result a pure function of the
    // governing progress, identical in both scroll directions.
    // The optional skip predicate excludes tweens owned by
    // another mechanism during the travel phase (the reticle is
    // glued by ticker; the proof exit is left to tl1 there).
    const targetsInclude = (child: gsap.core.Tween, set: Set<HTMLElement>) =>
      child.targets().some((target) => set.has(target as HTMLElement));
    const reticleTargetRefs = new Set<HTMLElement>([reticleWrapper]);

    // Memoized timeline rendering: applyGoverning runs on every
    // scroll event and re-renders neighbouring timelines at their
    // end/start extremes. Rendering the same timeline at the same
    // progress with the same skip set is a no-op, so it is skipped
    // (the cache is cleared whenever timelines are invalidated).
    let renderCache = new WeakMap<object, { progress: number; tag: string }>();
    const renderTimelineAt = (
      timeline: gsap.core.Timeline,
      progress: number,
      skip?: (child: gsap.core.Tween) => boolean,
      skipTag = "",
    ) => {
      const cached = renderCache.get(timeline);
      if (
        cached &&
        cached.tag === skipTag &&
        Math.abs(cached.progress - progress) < 0.00001
      ) {
        return;
      }
      renderCache.set(timeline, { progress, tag: skipTag });
      const time = progress * timeline.duration();
      timeline.getChildren().forEach((child) => {
        if (!(child instanceof gsap.core.Tween)) return;
        if (skip?.(child)) return;
        const duration = child.duration();
        if (duration === 0) return;
        const tweenProgress = gsap.utils.clamp(
          0,
          1,
          (time - child.startTime()) / duration,
        );
        // A tween already recorded at this progress no-ops when
        // set to the same value (and a forced render only
        // reapplies its first target), so step via the opposite
        // extreme first to guarantee every target re-renders.
        child.progress(tweenProgress === 0 ? 1 : 0, true);
        child.progress(tweenProgress, true);
      });
      // With a skip predicate the children above are already set;
      // a whole-timeline render here would re-apply the skipped
      // tweens. Without one, seek the timeline as before.
      if (!skip) timeline.progress(progress, true);
    };

    const hideProblemIntro = () => {
      gsap.set(problemEyebrow, { autoAlpha: 0 });
      gsap.set(problemCards, { autoAlpha: 0, y: 40 });
      // The lead's masked lines are owned by problemLeadReveal
      // (seeked to 0 by the governing render in this zone).
      problemWords.forEach((word) =>
        gsap.set(word, { autoAlpha: 0, yPercent: 115 }),
      );
      problemEyebrowWords.forEach((word) =>
        gsap.set(word, { autoAlpha: 0, yPercent: 115 }),
      );
    };

    // Every section after the stage, in page order. Problem is
    // inside the stage (layered with hero/proof) and governed by
    // tl2 under the stage pin (see applyGoverning); it is not a
    // ScrollStage. allStages is populated inside the build context
    // once the pins exist; applyGoverning is a no-op until then.
    interface ScrollStage {
      el: HTMLElement;
      toneAlt: boolean;
      fits: boolean;
      pin: ScrollTrigger | null;
      tl: gsap.core.Timeline | null;
    }
    let allStages: ScrollStage[] | null = null;

    // Stage-pin scroll landmarks (native scroll coords). The pin
    // runs BASE_PIN_VH (hero -> proof), where the hand-off starts,
    // then HANDOFF_VH (proof -> Problem in place), then INTRO_VH
    // of Problem hold, then the card carousel to the pin end.
    const stageLandmarks = (start: number) => {
      const vh = window.innerHeight;
      const handoffStart = start + BASE_PIN_VH * vh;
      const handoffEnd = handoffStart + HANDOFF_VH * vh;
      const introEnd = handoffEnd + INTRO_VH * vh;
      return { vh, handoffStart, handoffEnd, introEnd };
    };
    // tl2 progress as a pure function of scroll inside the stage
    // pin: 0->0.72 across the hand-off, 0.72->1 across the intro
    // hold, 1 through the carousel (the ticker owns the cards).
    const handoffProgressAt = (start: number, y: number) => {
      const lm = stageLandmarks(start);
      if (y < lm.handoffStart) return 0;
      if (y < lm.handoffEnd) {
        return ((y - lm.handoffStart) / (HANDOFF_VH * lm.vh)) * 0.72;
      }
      return 0.72 + clamp01((y - lm.handoffEnd) / (INTRO_VH * lm.vh)) * 0.28;
    };

    const clamp01 = (value: number) => gsap.utils.clamp(0, 1, value);
    // Scroll position where the section's top reaches the bottom
    // of the header (its pin start, had it been pinned).
    const topAtHeader = (el: HTMLElement) =>
      el.getBoundingClientRect().top + window.scrollY - metrics.headerHeight;
    const zoneEndOf = (stage: ScrollStage) =>
      stage.pin ? stage.pin.end : topAtHeader(stage.el);
    const entryEndOf = (stage: ScrollStage) =>
      stage.pin ? stage.pin.start : topAtHeader(stage.el);

    // One section's timeline progress as a continuous pure
    // function of scroll: the reveal runs over the entry travel
    // (previous zone end -> this pin start, or -> top-at-header
    // when unpinned), reaching 0.5 at the pin start and the hold
    // label 0.72 at 72% of the pin distance (Problem's existing
    // mapping), then 1 at the pin end. Unpinned sections reach
    // 0.72 at top-at-header and 1 one viewport later.
    const holdProgress = (
      stage: ScrollStage,
      entryStart: number,
      y: number,
    ) => {
      const entryEnd = entryEndOf(stage);
      if (stage.pin) {
        if (y < stage.pin.start) {
          return (
            clamp01((y - entryStart) / Math.max(1, entryEnd - entryStart)) * 0.5
          );
        }
        const pinDist = Math.max(1, stage.pin.end - stage.pin.start);
        const frac = holdFracOf(stage.el);
        const holdStart = stage.pin.start + frac * pinDist;
        if (y < holdStart) {
          return (
            0.5 +
            clamp01((y - stage.pin.start) / Math.max(1, frac * pinDist)) * 0.22
          );
        }
        return (
          0.72 +
          clamp01((y - holdStart) / Math.max(1, pinDist - frac * pinDist)) *
            0.28
        );
      }
      const entryP = clamp01(
        (y - entryStart) / Math.max(1, entryEnd - entryStart),
      );
      const afterP = clamp01((y - entryEnd) / window.innerHeight);
      return entryP * 0.72 + afterP * 0.28;
    };

    // Proof card text lines: after each card box arrives in
    // tl1 (boxes at 0.54 + 0.025 stagger), title then body lines
    // reveal; everything complete by the reticle travel end
    // (0.70) within tolerance.
    const seekProofCardLines = (p: number) => {
      proofCardReveals.forEach((reveal, i) => {
        const local = clamp01((p - (0.56 + i * 0.03)) / 0.11);
        reveal.title.anim?.progress(local);
        reveal.body.anim?.progress(clamp01((local - 0.3) / 0.7));
      });
    };
    // Problem lead lines: start at 50% of the hand-off travel
    // (tl2 0.36 of the 0-0.72 hand-off), complete by its end.
    const seekProblemLead = (tl2p: number) => {
      problemLeadReveal.anim?.progress(clamp01((tl2p - 0.36) / 0.22));
    };

    const applyGoverning = () => {
      if (!tl1 || !tl2 || !st1 || !allStages) return;
      const seq = allStages;
      const y = window.scrollY;
      const lm = stageLandmarks(st1.start);
      if (y < st1.start) {
        const p = st1.progress;
        renderTimelineAt(tl1, p);
        seekProofCardLines(p);
        seekProblemLead(0);
        hideProblemIntro();
        holdStages.forEach((stage) => {
          if (stage.tl) renderTimelineAt(stage.tl, 0);
        });
        return;
      }
      if (y < st1.end) {
        // Inside the one stage pin. tl1 owns hero -> proof over
        // the first BASE_PIN_VH; from the hand-off onward tl1 is
        // held at its end state (reticle skipped: the glue owns
        // it) and tl2 owns proof-out / Problem-in, then the
        // intro hold. The carousel keeps tl2 at its end state
        // (the ticker owns the cards).
        if (y < lm.handoffStart) {
          const baseDist = Math.max(1, lm.handoffStart - st1.start);
          const p = clamp01((y - st1.start) / baseDist);
          renderTimelineAt(tl1, p);
          seekProofCardLines(p);
          seekProblemLead(0);
          hideProblemIntro();
        } else {
          renderTimelineAt(
            tl1,
            1,
            (child) => targetsInclude(child, reticleTargetRefs),
            "reticle",
          );
          const tl2p = handoffProgressAt(st1.start, y);
          renderTimelineAt(tl2, tl2p);
          seekProofCardLines(1);
          seekProblemLead(tl2p);
          gsap.set(problemEyebrow, { autoAlpha: 1 });
        }
        holdStages.forEach((stage) => {
          if (stage.tl) renderTimelineAt(stage.tl, 0);
        });
        return;
      }
      // Past the stage pin: stage timelines at their end states
      // (tl1 reticle skipped for the glue), then the active hold
      // stage governs exactly as before, its entry travel
      // starting at the stage pin end.
      renderTimelineAt(
        tl1,
        1,
        (child) => targetsInclude(child, reticleTargetRefs),
        "reticle",
      );
      renderTimelineAt(tl2, 1);
      seekProofCardLines(1);
      seekProblemLead(1);
      gsap.set(problemEyebrow, { autoAlpha: 1 });
      let active = -1;
      for (let i = 0; i < seq.length; i++) {
        const entryStart = i === 0 ? st1.end : zoneEndOf(seq[i - 1]);
        if (y >= entryStart) active = i;
        else break;
      }
      if (active === -1) return;
      const activeStage = seq[active];
      const activeEntryStart =
        active === 0 ? st1.end : zoneEndOf(seq[active - 1]);
      for (let i = 0; i < active; i++) {
        const stage = seq[i];
        if (stage.tl) renderTimelineAt(stage.tl, 1);
      }
      if (activeStage.tl) {
        renderTimelineAt(
          activeStage.tl,
          holdProgress(activeStage, activeEntryStart, y),
        );
      }
      for (let i = active + 1; i < seq.length; i++) {
        const stage = seq[i];
        if (stage.tl) renderTimelineAt(stage.tl, 0);
      }
    };

    const syncTimelines = () => {
      if (!tl1 || !st1) return;
      renderCache = new WeakMap();
      tl1.invalidate();
      tl2?.invalidate();
      holdStages.forEach((stage) => stage.tl?.invalidate());
      applyGoverning();
    };

    // Cached fade boundaries + glue document tops, rebuilt after
    // every refresh (pin positions move on resize). The tickers
    // read only these numbers per frame: no layout reads and no
    // allocation in the scroll path.
    let fadeBoundaries:
      { start: number; end: number; toneAlt: boolean }[] | null = null;
    let solutionDocTop = 0;
    let solutionHeight = 0;
    const measureDocTop = (el: HTMLElement) => {
      const spacer = el.parentElement?.classList.contains("pin-spacer")
        ? el.parentElement
        : el;
      return spacer.offsetTop;
    };
    const rebuildFadeCache = () => {
      if (!st1 || !allStages) return;
      solutionDocTop = measureDocTop(solutionSection);
      solutionHeight = solutionSection.offsetHeight;
      const lm = stageLandmarks(st1.start);
      const baseDist = Math.max(1, lm.handoffStart - st1.start);
      const holdStartOf = (stage: ScrollStage) => {
        if (!stage.pin) return topAtHeader(stage.el);
        return (
          stage.pin.start +
          holdFracOf(stage.el) * (stage.pin.end - stage.pin.start)
        );
      };
      const boundaries: { start: number; end: number; toneAlt: boolean }[] = [
        {
          start: st1.start + 0.3 * baseDist,
          end: st1.start + 0.72 * baseDist,
          toneAlt: true,
        },
        // Proof -> Problem: grey fades to the page tone over the
        // whole hand-off, with the reference fade share/ease.
        { start: lm.handoffStart, end: lm.handoffEnd, toneAlt: false },
        // Problem -> Solution: from the stage pin end (Problem
        // leaves with the stage) to the solution hold.
        {
          start: st1.end,
          end: holdStartOf(allStages[0]),
          toneAlt: allStages[0].toneAlt,
        },
      ];
      for (let i = 0; i < allStages.length - 1; i++) {
        boundaries.push({
          start: zoneEndOf(allStages[i]),
          end: holdStartOf(allStages[i + 1]),
          toneAlt: allStages[i + 1].toneAlt,
        });
      }
      fadeBoundaries = boundaries;
    };

    // Proof cards sit left of the reticle's outer ring, stepped
    // to follow its arc: each card's bottom-right corner (the
    // point nearest the proof-corner centre) is kept
    // targetClearance outside the ring, so upper cards sit
    // further right than lower ones. The column width is
    // whatever remains between the header logo edge and the
    // bottom card's right edge, capped at the natural width;
    // per-card offsets are relative shifts from that column
    // position (CSS margin-left via --proof-card-offset, set
    // here through the CSSOM). If less than MIN_CARDS_WIDTH
    // remains for the bottom card, the ring itself shrinks
    // (floor on the ring radius) instead of letting the cards
    // overlap it. Right edges are clamped at the right page
    // padding (symmetric to the logo edge).
    // Three passes: width changes rewrap card text, which moves
    // the gaps the offsets derive from.
    const MIN_CARDS_WIDTH = 320;
    const targetClearance = RING_CLEARANCE_PX + 3;
    const syncProofCards = () => {
      if (!stage.classList.contains("is-staged")) return;
      const bottomCard = proofCards[proofCards.length - 1];
      const inner = proof.querySelector<HTMLElement>(
        "[data-proof-content] > div",
      );
      if (!bottomCard || !inner) return;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const innerStyle = getComputedStyle(inner);
      const naturalWidth =
        inner.getBoundingClientRect().width -
        (Number.parseFloat(innerStyle.paddingLeft) || 0) -
        (Number.parseFloat(innerStyle.paddingRight) || 0);
      const logo = document.querySelector<HTMLElement>("header a");
      const logoEdge = logo ? logo.getBoundingClientRect().left : 24;
      const measureGapFor = (card: HTMLElement) => {
        // Natural card bottom: exclude the reveal tween's y
        // transform (cards sit at y=40 until the proof reveal),
        // otherwise the gap is underestimated by that offset.
        const cardTransform = new DOMMatrixReadOnly(
          getComputedStyle(card).transform,
        );
        return (
          stage.getBoundingClientRect().bottom -
          (card.getBoundingClientRect().bottom - cardTransform.f)
        );
      };
      const dxFor = (radius: number, gap: number) =>
        Math.sqrt(Math.max(0, (radius + targetClearance) ** 2 - gap * gap));
      let ringRadius = metrics.ringRadiusPx;
      let floored = false;
      for (let pass = 0; pass < 3; pass++) {
        const gaps = proofCards.map(measureGapFor);
        const bottomGap = gaps[gaps.length - 1];
        let dxBottom = dxFor(ringRadius, bottomGap);
        let available = vw - dxBottom - logoEdge;
        if (available < MIN_CARDS_WIDTH) {
          const needDx = Math.max(0, vw - MIN_CARDS_WIDTH - logoEdge);
          ringRadius = Math.max(
            0,
            Math.sqrt(needDx * needDx + bottomGap * bottomGap) -
              targetClearance,
          );
          floored = true;
          dxBottom = dxFor(ringRadius, bottomGap);
          available = vw - dxBottom - logoEdge;
        }
        stage.style.setProperty("--proof-cards-dx", `${dxBottom}px`);
        stage.style.setProperty(
          "--proof-cards-width",
          `${Math.min(naturalWidth, Math.max(0, available))}px`,
        );
        const bottomRightEdge = vw - dxBottom;
        proofCards.forEach((card, index) => {
          const rightEdge = Math.min(
            vw - dxFor(ringRadius, gaps[index]),
            vw - logoEdge,
          );
          card.style.setProperty(
            "--proof-card-offset",
            `${Math.max(0, rightEdge - bottomRightEdge)}px`,
          );
        });
      }
      if (floored) {
        stage.style.setProperty("--reticle-ring-radius", `${ringRadius}px`);
        metrics.ringRadiusPx = ringRadius;
        metrics.proofScale =
          (ringRadius * 600) / (RING_OUTER_UNITS * PROOF_RETICLE_SIZE);
        metrics.problemScale =
          metrics.proofScale * (PROBLEM_SCALE_VISUAL / PROOF_SCALE_MAX);
      } else {
        stage.style.removeProperty("--reticle-ring-radius");
      }
    };

    // Problem carousel layout (staged only). Measures the slot
    // pitch (card height + stack gap), how many whole cards fit
    // the visible area (S), the SMALL clip offset (the lead's
    // bottom edge from the section top), and the card column
    // width: from the column's left edge (47vw at BIG, the logo
    // edge at SMALL) to RING_CLEARANCE_PX outside the problem
    // hold's outer ring. Column left and width are snapped to
    // whole device pixels (set as the stack's inline margin-left
    // and --challenge-card-width) so card borders stay 1px. The
    // clip box extends to the viewport's left edge (CSS), so the
    // first card's left border is never at a clip boundary.
    // Setting the width rewraps card text, so pitch/S are
    // re-measured over a few passes (like the proof cards). The
    // ticker below consumes only these numbers.
    let challengePitch = 234;
    let challengeVisibleCount = 3;
    let challengeCardWidth = 0;
    let challengeCardHeight = 210;
    let challengeCardsLeft = 0;
    // Arc placement: C is the reticle centre at the Problem hold
    // (top-right corner just under the header), R the outer ring
    // radius there, Rc = R + gap the circle the cards' top-right
    // corners ride. challengeTopY0 is the first slot's corner Y
    // in viewport coords while pinned: the clip top (header
    // bottom at BIG, the clip top at SMALL) plus the rest gap.
    // Exiting cards clip at the clip top itself, above the rest
    // gap. challengeRestTops[j] is card j's layout top within the
    // stack (transform-independent), so the ticker can place
    // each corner exactly on the circle with transforms.
    let challengeRc = 0;
    let challengeTopY0 = 0;
    let challengeRestTops: number[] = [];

    // Solution carousel layout (mirrored from Problem: top-left
    // corner, cards on left, text on right). The reticle centre C
    // is at the top-left corner just under the header. Cards ride
    // the circle of radius Rc = R + 24px around C; each card's
    // nearest corner to C (top-LEFT) lies on the circle, card
    // extends to the right. Cards enter from the LEFT edge gate.
    let solutionPitch = 234;
    let solutionVisibleCount = 3;
    let solutionCardWidth = 0;
    let solutionCardHeight = 210;
    let solutionCardsLeft = 0;
    let solutionRc = 0;
    let solutionTopY0 = 0;
    let solutionRestTops: number[] = [];
    const syncChallengeLayout = () => {
      if (!stage.classList.contains("is-staged")) return;
      if (!problemViewport || !problemStack || !problemCards.length) return;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const isBig = vw >= 1200;
      const logo = document.querySelector<HTMLElement>("header a");
      const logoEdge = logo
        ? logo.getBoundingClientRect().left
        : vw >= 1024
          ? 24
          : 16;
      const problemRingRadius =
        (RING_OUTER_UNITS / 600) * metrics.reticleSize * metrics.problemScale;
      challengeRc = problemRingRadius + RING_CLEARANCE_PX;
      const rawCardsLeft = isBig ? vw * 0.47 : logoEdge;
      challengeCardsLeft = snapPx(rawCardsLeft);
      challengeCardWidth = snapPx(
        Math.max(0, vw - problemRingRadius - RING_CLEARANCE_PX - rawCardsLeft),
      );
      problemStack.style.marginLeft = `${challengeCardsLeft}px`;
      // SMALL clip top: the lead's bottom edge, from the section top.
      let clipTop = 0;
      if (!isBig && problemLead) {
        let top = 0;
        let node: HTMLElement | null = problemLead;
        while (node && node !== problem) {
          top += node.offsetTop;
          node = node.offsetParent as HTMLElement | null;
        }
        clipTop = top + problemLead.offsetHeight;
      }
      challengeTopY0 =
        metrics.headerHeight + (isBig ? 0 : clipTop) + CHALLENGE_REST_GAP_PX;
      if (isBig) {
        problem.style.removeProperty("--challenge-clip-top");
      } else {
        problem.style.setProperty("--challenge-clip-top", `${clipTop}px`);
      }
      for (let pass = 0; pass < 3; pass++) {
        problem.style.setProperty(
          "--challenge-card-width",
          `${challengeCardWidth}px`,
        );
        const gap =
          Number.parseFloat(getComputedStyle(problemStack).rowGap) || 24;
        const cardHeight = Math.max(
          ...problemCards.map((card) => card.offsetHeight),
        );
        challengePitch = Math.max(1, cardHeight + gap);
        challengeCardHeight = cardHeight;
        // Visible slots by true fit: slot j fits when its bottom
        // edge (first slot top + j pitches + card height) ends at
        // least one rest gap above the viewport bottom. The last
        // slot needs no trailing pitch gap after it.
        const fit =
          window.innerHeight -
          CHALLENGE_REST_GAP_PX -
          challengeTopY0 -
          cardHeight;
        challengeVisibleCount = Math.max(
          1,
          Math.min(
            problemCards.length,
            fit < 0 ? 1 : 1 + Math.floor(fit / challengePitch),
          ),
        );
        // Layout tops within the stack (actual per-card heights
        // plus the flex gap; offsetHeight ignores transforms).
        let restTop = 0;
        challengeRestTops = problemCards.map((card) => {
          const top = restTop;
          restTop += card.offsetHeight + gap;
          return top;
        });
      }
      // Actual stack left edge (the stack itself carries no
      // transform, so this excludes the cards' carousel x),
      // snapped to whole device pixels like the margin above.
      const stackLeft = problemStack.getBoundingClientRect().left;
      if (Number.isFinite(stackLeft)) challengeCardsLeft = snapPx(stackLeft);
    };

    // Solution carousel layout (mirrored from Problem). Measures
    // the slot pitch, visible slots S, clip offset, and card
    // column width/position for the top-left corner. Cards sit
    // between the reticle ring and the text column (which is on
    // the right at ~66% vw). The card's top-LEFT corner rides the
    // circle radius Rc = R + 24px around C (top-left corner under
    // header). Column right edge is at RING_CLEARANCE_PX outside
    // the ring; column left edge is at ~66% vw (mirror of Problem's
    // 34%). Clip top at BIG is header bottom; at SMALL it's the
    // lead's bottom. Rest gap offsets first slot below clip top.
    const syncSolutionLayout = () => {
      if (!stage.classList.contains("is-staged")) return;
      const solutionViewport =
        solutionSection?.querySelector<HTMLElement>(".solution-viewport");
      const solutionStack =
        solutionSection?.querySelector<HTMLElement>(".solution-stack");
      const solutionCards = gsap.utils.toArray<HTMLElement>(
        solutionSection?.querySelectorAll("[data-ix='large']") || [],
      );
      const solutionLead =
        solutionSection?.querySelector<HTMLElement>("[data-ix='lead']");
      if (!solutionViewport || !solutionStack || !solutionCards.length) return;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const isBig = vw >= 1200;
      const solutionRingRadius =
        (RING_OUTER_UNITS / 600) * metrics.reticleSize * metrics.problemScale;
      solutionRc = solutionRingRadius + RING_CLEARANCE_PX;
      // Text column on the right (black box): left edge at 62% vw
      // (about 1178px at 1900px), right edge at page right padding.
      // Cards column on the left: cards ride the ring arc, their
      // right edge at the top slot must stay inside the outer boundary
      // at about 52% vw (985px at 1900px). The card width is derived
      // from the available space between the ring + clearance and the
      // outer boundary (52% vw), capped at ~375px, min 340px.
      const textColumnLeft = isBig ? vw * 0.62 : 0;
      const cardsOuterBoundary = isBig ? vw * 0.52 : vw;
      const rawCardsRight = solutionRingRadius + RING_CLEARANCE_PX;
      const availableWidth = cardsOuterBoundary - rawCardsRight;
      solutionCardsLeft = snapPx(rawCardsRight);
      solutionCardWidth = snapPx(Math.min(Math.max(340, availableWidth), 375));
      solutionStack.style.marginLeft = `${solutionCardsLeft}px`;
      // SMALL clip top: the lead's bottom edge, from the section top.
      let clipTop = 0;
      if (!isBig && solutionLead) {
        // Clip below the lowest text element (lead or link row) so
        // cards never show beside or behind the right-aligned links.
        const textEls = [
          solutionLead,
          solutionSection.querySelector<HTMLElement>("ul[data-ix='small']"),
        ];
        for (const el of textEls) {
          if (!el) continue;
          let top = 0;
          let node: HTMLElement | null = el;
          while (node && node !== solutionSection) {
            top += node.offsetTop;
            node = node.offsetParent as HTMLElement | null;
          }
          clipTop = Math.max(clipTop, top + el.offsetHeight);
        }
      }
      solutionTopY0 =
        metrics.headerHeight + (isBig ? 0 : clipTop) + CHALLENGE_REST_GAP_PX;
      if (isBig) {
        solutionSection.style.removeProperty("--solution-clip-top");
      } else {
        solutionSection.style.setProperty(
          "--solution-clip-top",
          `${clipTop}px`,
        );
      }
      for (let pass = 0; pass < 3; pass++) {
        solutionSection.style.setProperty(
          "--solution-card-width",
          `${solutionCardWidth}px`,
        );
        const gap =
          Number.parseFloat(getComputedStyle(solutionStack).rowGap) || 24;
        const cardHeight = Math.max(
          ...solutionCards.map((card) => card.offsetHeight),
        );
        solutionPitch = Math.max(1, cardHeight + gap);
        solutionCardHeight = cardHeight;
        // Visible slots by true fit: slot j fits when its bottom
        // edge (first slot top + j pitches + card height) ends at
        // least one rest gap above the viewport bottom.
        const fit =
          window.innerHeight -
          CHALLENGE_REST_GAP_PX -
          solutionTopY0 -
          cardHeight;
        solutionVisibleCount = Math.max(
          1,
          Math.min(
            solutionCards.length,
            fit < 0 ? 1 : 1 + Math.floor(fit / solutionPitch),
          ),
        );
        // Layout tops within the stack (actual per-card heights
        // plus the flex gap; offsetHeight ignores transforms).
        let restTop = 0;
        solutionRestTops = solutionCards.map((card) => {
          const top = restTop;
          restTop += card.offsetHeight + gap;
          return top;
        });
      }
      // Actual stack left edge (the stack itself carries no
      // transform, so this excludes the cards' carousel x),
      // snapped to whole device pixels like the margin above.
      const stackLeft = solutionStack.getBoundingClientRect().left;
      if (Number.isFinite(stackLeft)) solutionCardsLeft = snapPx(stackLeft);
    };

    // Re-measure everything after layout settles, then invalidate
    // both timelines so cached function-based end values are
    // recomputed from the fresh metrics, and re-render the
    // governing zone. Runs (rAF-deferred, deduplicated) after
    // every ScrollTrigger refresh: resize, font load, toggles.
    let syncQueued = false;
    const syncReticleGeometry = () => {
      if (syncQueued) return;
      syncQueued = true;
      requestAnimationFrame(() => {
        syncQueued = false;
        if (!active) return;
        metrics = measureMetrics();
        syncProofCards();
        syncChallengeLayout();
        syncSolutionLayout();
        placeReticleWrapper();
        rebuildFadeCache();
        tl1?.invalidate();
        tl2?.invalidate();
        syncTimelines();
      });
    };

    const context = gsap.context(() => {
      // Explicit start states. Hero visible; every staged element
      // hidden with autoAlpha (visibility hidden, not focusable).
      // WP5: Wrapper authored at proof size. Hero start scale = 1/PROOF_SCALE_MAX.
      const heroStartScale = 1 / PROOF_SCALE_MAX;
      gsap.set(heroText, { autoAlpha: 1, y: 0 });
      gsap.set(reticleWrapper, {
        x: 0,
        y: 0,
        scale: heroStartScale,
        opacity: reticleOpacity,
        transformOrigin: "center center",
      });
      gsap.set(proofBackground, { opacity: 0 });
      // Eyebrow/heading words start masked below (yPercent 115);
      // the eyebrow elements themselves stay visible containers.
      // The Problem lead's lines start hidden in their masks via
      // problemLeadReveal; the element is never hidden.
      gsap.set(proofWords, { autoAlpha: 0, yPercent: 115 });
      gsap.set(proofCards, { autoAlpha: 0, y: 40 });
      gsap.set(problemEyebrow, { autoAlpha: 0 });
      gsap.set(problemWords, { autoAlpha: 0, yPercent: 115 });
      gsap.set(problemCards, { autoAlpha: 0, y: 40 });
      // Solution start states (hidden until Problem -> Solution hand-off).
      gsap.set(solutionEyebrow, { opacity: 0 });
      gsap.set(solutionCards, { autoAlpha: 0, y: 40 });

      // Inline start states now replace the pre-build CSS hiding.
      stage.classList.remove("is-prestaged");

      // ============================================================
      // PIN 1 timeline: Hero -> Proof. Duration exactly 1, so
      // positions below are progress values.
      // 0.00-0.12 HOLD A, 0.12-0.30 hero out, 0.30-0.70 reticle
      // move + proof in, 0.72-1.00 HOLD B.
      // ============================================================
      tl1 = gsap.timeline({ paused: true });
      tl1.addLabel("hero", 0);
      tl1.addLabel("toProof", 0.3);
      tl1.addLabel("proof", 0.72);

      tl1.fromTo(
        heroText,
        { autoAlpha: 1, y: 0, immediateRender: true },
        {
          autoAlpha: 0,
          y: (index) => -40 - index * 5,
          duration: 0.18,
          stagger: 0.015,
          ease: "none",
        },
        0.12,
      );

      // Reticle scale and translation in ONE fromTo at one
      // position, both with explicit start states. End values are
      // pure functions of the settled viewport size and the
      // post-refresh measured start centre (never of the
      // transformed wrapper rect).
      // WP5: Wrapper authored at proof size (1364px at the
      // reference width). Hero start scale = 1/PROOF_SCALE_MAX.
      // Proof end scale = metrics.proofScale, so the outer ring
      // radius at the proof hold is RATIO x viewport width at
      // every width, for the one PROOF_CORNER.
      tl1.fromTo(
        reticleWrapper,
        {
          x: 0,
          y: 0,
          scale: heroStartScale,
          opacity: reticleOpacity,
          transformOrigin: "center center",
          immediateRender: true,
        },
        {
          x: () => cornerPoint(PROOF_CORNER).x - metrics.startCx,
          y: () => cornerPoint(PROOF_CORNER).y - metrics.startCy,
          scale: () => metrics.proofScale,
          opacity: reticleOpacity * 0.55,
          duration: 0.4,
          ease: "none",
        },
        0.3,
      );

      // The proof background layer is driven by ticker
      // (syncProofBackground), not by this timeline.

      // Proof reveal, scrubbed with the reticle travel above
      // (0.30-0.70): starts at about 25% of the travel (0.40),
      // eyebrow words, then heading words in their masks, then
      // the card boxes; card text lines follow in
      // seekProofCardLines. All complete by the travel end.
      tl1.fromTo(
        proofEyebrowWords,
        { autoAlpha: 0, yPercent: 115, immediateRender: true },
        { autoAlpha: 1, yPercent: 0, duration: 0.08, ease: "none" },
        0.4,
      );
      // Element-level mirror of the eyebrow word tween: the words
      // carry the masked swipe, the element carries hidden/visible
      // at the extremes (measured by HOLD A / problem-hold tests).
      tl1.fromTo(
        proofEyebrow,
        { autoAlpha: 0, immediateRender: true },
        { autoAlpha: 1, duration: 0.08, ease: "none" },
        0.4,
      );

      tl1.fromTo(
        proofWords,
        { autoAlpha: 0, yPercent: 115, immediateRender: true },
        {
          autoAlpha: 1,
          yPercent: 0,
          duration: 0.09,
          stagger: 0.006,
          ease: "none",
        },
        0.44,
      );

      tl1.fromTo(
        proofCards,
        { autoAlpha: 0, y: 32, immediateRender: true },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.11,
          stagger: 0.025,
          ease: "none",
        },
        0.54,
      );

      // Hold B padding so the timeline duration is exactly 1.
      tl1.to({}, { duration: 0.28, ease: "none" }, 0.72);

      // ============================================================
      // Hand-off timeline: Proof -> Problem, in place inside the
      // stage pin. Duration exactly 1, seeked 0->0.72 across the
      // HANDOFF_VH hand-off and 0.72->1 across the intro hold.
      // Proof swipes up and out first (eyebrow words, heading
      // words, then the three cards, all gone by ~0.24), Problem
      // masked words swipe up into place from 0.18 (about 25%
      // of the reticle's hand-off travel), lead lines and cards
      // follow. Every tween has immediateRender false, and this
      // timeline is only seeked while the stage pin's hand-off
      // zone governs.
      // ============================================================
      tl2 = gsap.timeline({ paused: true });
      tl2.addLabel("problemIn", 0);
      tl2.addLabel("problemHold", 0.72);

      // Opening tweens start at 0.001, not 0: on a paused timeline
      // a tween at time 0 renders its start values on creation
      // (the playhead is already there), which would paint tl2's
      // proof-visible start state over pin 1's proof hold.
      // (The background crossfade is ticker-driven over the whole
      // hand-off; see syncSectionBackgrounds.)

      tl2.fromTo(
        proofEyebrowWords,
        { autoAlpha: 1, yPercent: 0, immediateRender: false },
        { autoAlpha: 0, yPercent: -115, duration: 0.16, ease: "none" },
        0.001,
      );
      // Element-level mirror (see tl1): hidden again by tl2 end.
      tl2.fromTo(
        proofEyebrow,
        { autoAlpha: 1, immediateRender: false },
        { autoAlpha: 0, duration: 0.16, ease: "none" },
        0.001,
      );

      tl2.fromTo(
        proofWords,
        { autoAlpha: 1, yPercent: 0, immediateRender: false },
        {
          autoAlpha: 0,
          yPercent: -115,
          duration: 0.16,
          stagger: 0.004,
          ease: "none",
        },
        0.001,
      );

      tl2.fromTo(
        proofCards,
        { autoAlpha: 1, y: 0, immediateRender: false },
        {
          autoAlpha: 0,
          y: -60,
          duration: 0.14,
          stagger: 0.01,
          ease: "none",
        },
        0.08,
      );

      // The reticle has no tweens in this timeline: from the
      // hand-off start onward the ticker glue owns its x, y,
      // scale and opacity as pure functions of scroll (see
      // glueReticle).

      // Problem in: masked swipe-up reveal scrubbed with the
      // reticle's rise up the right edge (the hand-off is tl2
      // 0-0.72; the reveal starts at about 25% of that travel).
      // Eyebrow words, then heading words, then lead lines
      // (seekProblemLead), then cards (ticker). Order holds by
      // start time; each overlaps the previous element's tail.
      tl2.fromTo(
        problemEyebrowWords,
        { autoAlpha: 0, yPercent: 115, immediateRender: false },
        { autoAlpha: 1, yPercent: 0, duration: 0.1, ease: "none" },
        0.18,
      );

      tl2.fromTo(
        problemWords,
        { autoAlpha: 0, yPercent: 115, immediateRender: false },
        {
          autoAlpha: 1,
          yPercent: 0,
          duration: 0.1,
          stagger: 0.008,
          ease: "none",
        },
        0.24,
      );

      // Problem lead lines are owned by problemLeadReveal
      // (seekProblemLead), not by this timeline.

      // Problem cards are owned by the syncChallengeCards ticker
      // (hand-off reveal fraction + arc carousel), not by this
      // timeline.

      // Hold padding so the timeline duration is exactly 1.
      tl2.to({}, { duration: 0.28, ease: "none" }, 0.72);

      // Pin-only ScrollTrigger for the whole stage. onUpdate
      // renders the governing timeline exactly; no playhead
      // smoothing tweens. Length: BASE_PIN_VH (hero -> proof) +
      // HANDOFF_VH (proof -> Problem hand-off) + INTRO_VH
      // (Problem hold) + one carousel step per problem card.
      st1 = ScrollTrigger.create({
        trigger: stage,
        start: () => `top top+=${metrics.headerHeight}`,
        end: () =>
          `+=${window.innerHeight * (BASE_PIN_VH + HANDOFF_VH + INTRO_VH + problemCards.length * CHALLENGE_STEP_VH)}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: () => {
          applyGoverning();
        },
      });

      // Scrubbed reveal timelines for Solution / How it works /
      // FAQ / CTA (same shape as the Problem intro: eyebrow,
      // heading words, lead, large blocks, smalls). The CTA's
      // heading sits inside its one large block, so the block
      // carries that reveal. Start states are set explicitly and
      // every tween has immediateRender false, so a timeline only
      // paints while applyGoverning renders it.
      const buildHoldTimeline = (stage: HoldStage) => {
        const el = stage.el;
        const eyebrow = el.querySelector<HTMLElement>("[data-ix='eyebrow']");
        const heading = el.querySelector<HTMLElement>("h2");
        const lead = el.querySelector<HTMLElement>("[data-ix='lead']");
        const larges = gsap.utils.toArray<HTMLElement>(
          el.querySelectorAll("[data-ix='large']"),
        );
        const smalls = gsap.utils.toArray<HTMLElement>(
          el.querySelectorAll("[data-ix='small']"),
        );
        let words: HTMLElement[] = [];
        if (heading && el !== ctaSection) {
          const split = SplitText.create(heading, {
            type: "words",
            aria: "auto",
          });
          holdSplits.push(split);
          words = split.words as HTMLElement[];
        }
        const tl = gsap.timeline({ paused: true });
        // Opacity only (never autoAlpha): elements stay focusable
        // while their reveal is pending, so Tab can move into the
        // section and the focus handler can scroll to the hold
        // (where progress >= 0.5 means the reveal is complete).
        if (eyebrow) {
          tl.fromTo(
            eyebrow,
            { opacity: 0, y: 28, immediateRender: false },
            { opacity: 1, y: 0, duration: 0.18, ease: "none" },
            0.06,
          );
        }
        if (words.length) {
          tl.fromTo(
            words,
            { opacity: 0, y: 32, immediateRender: false },
            {
              opacity: 1,
              y: 0,
              duration: 0.1,
              stagger: 0.008,
              ease: "none",
            },
            0.14,
          );
        }
        if (lead) {
          tl.fromTo(
            lead,
            { opacity: 0, y: 24, immediateRender: false },
            { opacity: 1, y: 0, duration: 0.14, ease: "none" },
            0.24,
          );
        }
        if (larges.length) {
          tl.fromTo(
            larges,
            { opacity: 0, y: 40, immediateRender: false },
            {
              opacity: 1,
              y: 0,
              duration: 0.2,
              stagger: 0.02,
              ease: "none",
            },
            0.36,
          );
        }
        if (smalls.length) {
          tl.fromTo(
            smalls,
            { opacity: 0, y: 24, immediateRender: false },
            { opacity: 1, y: 0, duration: 0.15, ease: "none" },
            0.36,
          );
        }
        // How it works: the three steps light up in order across the
        // hold (starts 0.40 / 0.55 / 0.70, 0.1 each). Scrubbed via the
        // --lit custom property so it reverses exactly.
        const steps =
          el === howSection
            ? gsap.utils.toArray<HTMLElement>(
                el.querySelectorAll("[data-step]"),
              )
            : [];
        steps.forEach((step, i) => {
          tl.fromTo(
            step,
            { "--lit": 0, immediateRender: false },
            { "--lit": 1, duration: 0.1, ease: "none" },
            0.4 + i * 0.15,
          );
        });
        tl.to({}, { duration: 0.08, ease: "none" }, 0.92);
        stage.tl = tl;
        if (steps.length) gsap.set(steps, { "--lit": 0 });
        if (eyebrow) gsap.set(eyebrow, { opacity: 0, y: 28 });
        if (words.length) gsap.set(words, { opacity: 0, y: 32 });
        if (lead) gsap.set(lead, { opacity: 0, y: 24 });
        if (larges.length) gsap.set(larges, { opacity: 0, y: 40 });
        if (smalls.length) gsap.set(smalls, { opacity: 0, y: 24 });
      };
      holdStages.forEach(buildHoldTimeline);

      // Pinned holds for the sections that fit, created in page
      // order with the same hold-length constant as Problem.
      holdStages.forEach((stage) => {
        if (!stage.fits) return;
        const pinEnd =
          typeof stage.pinEnd === "function"
            ? stage.pinEnd()
            : (stage.pinEnd ?? SECTION_HOLD_END);
        stage.pin = ScrollTrigger.create({
          trigger: stage.el,
          start: () => `top top+=${metrics.headerHeight}`,
          end: pinEnd,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: () => {
            applyGoverning();
          },
        });
        pinnedByEl.set(stage.el, stage);
      });

      allStages = [...holdStages];
      rebuildFadeCache();

      // Reticle glue from the hand-off start onward (ticker).
      // One continuous mechanism, a pure function of scroll: over
      // the proof -> Problem hand-off the centre travels up the
      // right edge from the proof corner (bottom-right) to the
      // top-right corner just under the header, with the same
      // scrub as the text; it then stays fixed there, at the
      // Problem hold size, through the intro hold and the whole
      // card carousel. After the last card it travels along the
      // top edge (just under the header) from right to left,
      // scrubbed with the background fade's travel to the
      // solution hold, stays at the top-left corner through that
      // hold, then leaves with the page and fades out before
      // section 04. Scale eases from the proof hold size to the
      // problem hold size across the hand-off (both
      // viewport-ratio sized, see measureMetrics) and stays
      // there; opacity eases 0.55x to 0.5x of the natural value
      // and only fades in the final leave.
      // Before the hand-off start, tl1 owns the wrapper.
      // One gsap.set per frame for all transform properties:
      // separate quickSetters for x/y/scale keep separate
      // transform caches and overwrite each other's values.
      let glueHidden = false;
      let lastGlueX: number | null = null;
      let lastGlueY: number | null = null;
      let lastGlueScale: number | null = null;
      let lastGlueOpacity: number | null = null;
      const glueReticle = () => {
        if (!st1 || !solutionSection) return;
        // Rendered (smoothed) scroll for position, so the centre
        // stays glued to the rendered hand-off while
        // ScrollSmoother catches up after each wheel step. The
        // tl1 handover itself keys off the native target so tl1
        // hands over at the same scroll point as before.
        const scrollY = smoother ? smoother.scrollTop() : window.scrollY;
        const lm = stageLandmarks(st1.start);
        if (window.scrollY < lm.handoffStart) {
          if (glueHidden) {
            glueHidden = false;
            reticleWrapper.classList.remove("is-hidden");
            gsap.set(reticleWrapper, { visibility: "visible" });
          }
          return;
        }
        const headerBottom = metrics.headerHeight;
        const vh = window.innerHeight;
        const viewportW =
          document.documentElement.clientWidth || window.innerWidth;
        const solutionPin = holdStages[0].pin;
        const solutionAtHeader = solutionPin
          ? solutionPin.start
          : solutionDocTop - headerBottom;
        const solutionHoldStart = solutionPin
          ? solutionPin.start +
            SOLUTION_HOLD_FRAC() * (solutionPin.end - solutionPin.start)
          : solutionAtHeader;
        const solutionHoldEnd = solutionPin
          ? solutionPin.end
          : Math.max(solutionAtHeader, solutionDocTop + solutionHeight - vh);
        const howPin = holdStages[1]?.pin;
        const partnersPin = holdStages[2]?.pin;
        const howPinStart = howPin ? howPin.start : solutionHoldEnd + vh;
        const howHoldEnd = howPin ? howPin.end : howPinStart + vh;
        const partnersPinStart = partnersPin
          ? partnersPin.start
          : howHoldEnd + vh;
        let centreX = viewportW;
        let centreY: number;
        let scale = metrics.problemScale;
        let opacity = reticleOpacity * 0.5;
        let hidden = false;

        if (scrollY < lm.handoffEnd) {
          const p = gsap.utils.clamp(
            0,
            1,
            (scrollY - lm.handoffStart) / Math.max(1, HANDOFF_VH * vh),
          );
          centreY = gsap.utils.interpolate(
            cornerPoint(PROOF_CORNER).y,
            headerBottom,
            p,
          );
          scale = gsap.utils.interpolate(
            metrics.proofScale,
            metrics.problemScale,
            p,
          );
          opacity = gsap.utils.interpolate(
            reticleOpacity * 0.55,
            reticleOpacity * 0.5,
            p,
          );
        } else if (scrollY < st1.end) {
          centreY = headerBottom;
        } else if (scrollY < solutionHoldStart) {
          // Problem -> Solution transition: reticle travels along
          // top edge from right to left, scrubbed with scroll.
          const travel = Math.max(1, solutionHoldStart - st1.end);
          const p = FADE_EASE(
            gsap.utils.clamp(0, 1, (scrollY - st1.end) / (FADE_SHARE * travel)),
          );
          centreX = viewportW * (1 - p);
          centreY = headerBottom;
        } else if (scrollY < solutionHoldEnd) {
          // Solution hold and carousel: reticle fixed at top-left
          // corner just under the header.
          centreX = 0;
          centreY = headerBottom;
        } else if (scrollY < howHoldEnd) {
          // Solution -> How it works: reticle travels down the left
          // edge, then along the bottom edge, to the bottom-right
          // corner (two legs, sized by distance, linear). Finishes
          // over FADE_SHARE of the span so it is settled before the
          // How it works pin starts. Then it stays fixed there
          // through the How it works hold.
          const travel = Math.max(1, howPinStart - solutionHoldEnd);
          const p = gsap.utils.clamp(
            0,
            1,
            (scrollY - solutionHoldEnd) / (FADE_SHARE * travel),
          );
          const leg1 = Math.max(1, vh - headerBottom);
          const leg2 = Math.max(1, viewportW);
          const frac1 = leg1 / (leg1 + leg2);
          if (p < frac1) {
            centreX = 0;
            centreY = headerBottom + leg1 * (p / frac1);
          } else {
            centreX = leg2 * ((p - frac1) / (1 - frac1));
            centreY = vh;
          }
        } else {
          // Partners: reticle stays in the bottom-right corner and
          // fades 0.5x -> 0 from the end of the How it works hold
          // until the Partners pin starts. It does not scroll away.
          centreX = viewportW;
          centreY = vh;
          const fadeP = gsap.utils.clamp(
            0,
            1,
            (scrollY - howHoldEnd) / Math.max(1, partnersPinStart - howHoldEnd),
          );
          opacity = gsap.utils.interpolate(reticleOpacity * 0.5, 0, fadeP);
          hidden = fadeP >= 1;
        }

        if (hidden) {
          if (!glueHidden) {
            glueHidden = true;
            reticleWrapper.classList.add("is-hidden");
            gsap.set(reticleWrapper, { autoAlpha: 0 });
          }
          return;
        }
        if (glueHidden) {
          glueHidden = false;
          reticleWrapper.classList.remove("is-hidden");
          gsap.set(reticleWrapper, { visibility: "visible" });
        }
        if (
          lastGlueX !== null &&
          lastGlueY !== null &&
          lastGlueScale !== null &&
          lastGlueOpacity !== null &&
          lastGlueX === centreX - metrics.startCx &&
          lastGlueY === centreY - metrics.startCy &&
          lastGlueScale === scale &&
          lastGlueOpacity === opacity
        ) {
          return;
        }
        lastGlueX = centreX - metrics.startCx;
        lastGlueY = centreY - metrics.startCy;
        lastGlueScale = scale;
        lastGlueOpacity = opacity;
        gsap.set(reticleWrapper, {
          x: centreX - metrics.startCx,
          y: centreY - metrics.startCy,
          scale,
          opacity,
        });
      };
      gsap.ticker.add(glueReticle);
      extraCleanups.push(() => gsap.ticker.remove(glueReticle));

      // Problem cards ride ONE belt ("conveyor"): pure function
      // of scroll via a single parameter u in pitches. Card j's
      // belt index is i = j - u; its box position is one fixed
      // path function of i, written for every card in this one
      // ticker pass per frame from the rendered scroll
      // (smoother.scrollTop()), so no card lags another.
      // Path (top-right corner, nearest C):
      //  - i <= S-1: slots on the circle radius Rc = R + 24px
      //    around C (fixed at the top-right corner just under
      //    the header through the whole Problem view); corner Y
      //    = first slot Y + i * pitch, X from the circle formula
      //    (clamped to the viewport right edge where the circle
      //    no longer reaches). i < 0 continues up the circle
      //    and out under the header line (clipped there).
      //  - S-1 < i <= S: the gate segment from the last slot to
      //    the staging point G (left edge exactly at the viewport
      //    right edge, corner Y = last slot Y + one card height,
      //    i.e. the entering card's top starts level with the
      //    last slot's bottom edge). X is interpolated with a
      //    mild lag power; Y rises linearly. The entering box
      //    then always clears the card rising out of the last
      //    slot: their vertical gap is (1-f)*(pitch - card
      //    height) >= 0 for every gate fraction f, so the boxes
      //    never overlap at any width. The corner finishes on
      //    the circle.
      //  - i > S: parked at G, fully outside the right edge.
      // u by scroll: hand-off (problem-in, tl2 progress
      // 0.36->0.72) u goes -S -> 0 so the cards emerge through
      // the gate as a train in data order; the intro hold keeps
      // u = 0; each carousel step k takes u k-1 -> k over
      // CHALLENGE_STEP_VH of scroll (20% rest, 60% move, 20% rest,
      // sine-in-out). Scrolling up reverses everything exactly.
      // Card text reveal is a function of belt offset
      // (i - final slot): 1.0 -> 0 over the last pitch of the
      // card's travel, title then sentence, swiping up.
      // Card x/y transforms are snapped to whole device pixels
      // (snapPx) so the 1px borders stay crisp; the snap moves
      // a corner by at most half a device pixel.
      // The clip wrapper's top is the header bottom at BIG
      // (viewport top 0 of the pinned stage) and the lead's
      // bottom at SMALL, so no card shows above it. The rest
      // gap only offsets the first slot below that clip top;
      // exiting cards still clip exactly at the clip top. The
      // clip box extends to the viewport's left edge (CSS), so
      // card 1's left border is never flush with a clip edge;
      // it still clips at the right (viewport edge).
      const syncChallengeCards = () => {
        if (!st1 || !problemCards.length) return;
        const y = smoother ? smoother.scrollTop() : window.scrollY;
        const lm = stageLandmarks(st1.start);
        const carouselStartY = lm.introEnd;
        const count = problemCards.length;
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const restCornerX = challengeCardsLeft + challengeCardWidth;
        const S = challengeVisibleCount;
        const lastSlot = S - 1;
        // Belt path: top-right corner position (viewport coords
        // while pinned) for belt index i. See the block comment
        // above for the three segments.
        const beltCorner = (i: number) => {
          const circleX = (cornerY: number) => {
            const dyC = cornerY - metrics.headerHeight;
            const inside = challengeRc * challengeRc - dyC * dyC;
            return inside > 0 ? vw - Math.sqrt(inside) : vw;
          };
          if (i <= lastSlot) {
            const cornerY = challengeTopY0 + i * challengePitch;
            return { x: circleX(cornerY), y: cornerY };
          }
          const f = clamp01(i - lastSlot);
          const slotY = challengeTopY0 + lastSlot * challengePitch;
          const slotX = circleX(slotY);
          const gateX = vw + challengeCardWidth;
          // Gate staging point one card height below the last
          // slot (see the belt block comment): the entering
          // card rises diagonally from below-right into the
          // slot, staying a full (1-f)*(pitch - card height)
          // below the card ahead of it, so the boxes can never
          // overlap. X lags mildly (power on the segment
          // fraction) so the card eases in from the right edge.
          const gateY = slotY + challengeCardHeight;
          const fx = Math.pow(f, 1.5);
          return {
            x: slotX + (gateX - slotX) * fx,
            y: slotY + (gateY - slotY) * f,
          };
        };
        // Card inner text from belt reveal progress (0 hidden,
        // 1 arrived): title unit swipes up first, then the
        // masked sentence lines. Pure function of the same belt
        // index as the box.
        const setCardText = (index: number, textLocal: number) => {
          const reveal = problemCardReveals[index];
          if (!reveal) return;
          if (reveal.title) {
            gsap.set(reveal.title, {
              yPercent: (1 - textLocal) * 100,
              autoAlpha: textLocal,
            });
          }
          reveal.body.anim?.progress(clamp01((textLocal - 0.25) / 0.75));
        };
        // The one belt parameter u (pitches) as a pure function
        // of rendered scroll. Hand-off: the problem-in phase is
        // tl2 progress 0->0.72; the belt runs over its second
        // half (0.36->0.72), u from -S (all cards waiting at G)
        // to 0 (rest slots), after the text column has started.
        // Carousel: step k takes u from k-1 to k over CHALLENGE_STEP_VH
        // (20% rest, 60% move, 20% rest, sine-in-out).
        let u: number;
        if (y <= carouselStartY) {
          const progress = handoffProgressAt(st1.start, y);
          u = -S + S * clamp01((progress - 0.36) / 0.36);
        } else {
          const carouselDist = Math.max(1, st1.end - carouselStartY);
          const cp = clamp01((y - carouselStartY) / carouselDist);
          const stepFloat = cp * count;
          const step = Math.min(count - 1, Math.floor(stepFloat));
          const localU = clamp01(stepFloat - step);
          const moveRaw = localU;
          u = step + moveRaw;
        }
        const clipTopAbs = challengeTopY0 - CHALLENGE_REST_GAP_PX;
        const lastCardState = new Map<
          number,
          { x: number; y: number; a: number }
        >();
        problemCards.forEach((card, index) => {
          const i = index - u;
          const corner = beltCorner(i);
          // The card is invisible only while parked at G beyond
          // the gate (i >= S) or fully above the clip top; on
          // the belt itself it is opaque (no box fade).
          const onBelt = i < S && corner.y + challengeCardHeight > clipTopAbs;
          const nx = snapPx(corner.x - restCornerX);
          const ny = snapPx(
            corner.y -
              (challengeTopY0 +
                (challengeRestTops[index] ?? index * challengePitch)),
          );
          const na = onBelt ? 1 : 0;
          const prev = lastCardState.get(index);
          if (prev && prev.x === nx && prev.y === ny && prev.a === na) {
            return;
          }
          lastCardState.set(index, { x: nx, y: ny, a: na });
          gsap.set(card, {
            x: nx,
            y: ny,
            autoAlpha: na,
          });
          // Text reveal over the last pitch of travel to the
          // card's final slot (slot_j = its rest slot, or the
          // last slot for cards that enter in the carousel).
          const slotJ = Math.min(index, lastSlot);
          setCardText(index, clamp01(1 - (i - slotJ)));
        });
      };
      gsap.ticker.add(syncChallengeCards);
      extraCleanups.push(() => gsap.ticker.remove(syncChallengeCards));

      // Solution cards ride ONE belt (mirrored from Problem):
      // top-left corner C, cards on the left, entering from LEFT
      // edge gate. Card j's belt index i = j - u; top-LEFT corner
      // rides the circle radius Rc = R + 24px around C (fixed at
      // top-left corner under header). Path segments (mirrored):
      //  - i <= S-1: slots on the circle; corner Y = first slot Y
      //    + i * pitch, X from circle formula (clamped to 0 at
      //    left edge). i < 0 continues up the circle and out under
      //    the header line (clipped there).
      //  - S-1 < i <= S: gate segment from last slot to staging
      //    point G (right edge exactly at viewport left edge = 0,
      //    corner Y = last slot Y + one card height). X interpolated
      //    with mild lag power; Y rises linearly. Entering box
      //    clears the card ahead: vertical gap
      //    (1-f)*(pitch - card height) >= 0.
      //  - i > S: parked at G, fully outside the left edge.
      // u by scroll: Problem -> Solution hand-off (reticle travel
      // along top edge) u goes -S -> 0 so cards emerge through the
      // left gate in data order; intro hold keeps u = 0; each
      // carousel step k takes u k-1 -> k over SOLUTION_STEP_VH (20% rest,
      // 60% move, 20% rest, sine-in-out). Scrolling up reverses.
      // Card text reveal over last pitch of travel to final slot.
      // Card x/y transforms snapped to whole device pixels.
      // Clip wrapper top at header bottom (BIG) or lead bottom
      // (SMALL); rest gap offsets first slot below clip top.
      // Clip box extends to viewport RIGHT edge (CSS), so card
      // right border never flush with clip boundary; clips at LEFT.
      const syncSolutionCards = () => {
        if (!st1 || !solutionCards.length) return;
        const y = smoother ? smoother.scrollTop() : window.scrollY;
        const lm = stageLandmarks(st1.start);
        const solutionPin = holdStages[0].pin;
        const solutionAtHeader = solutionPin
          ? solutionPin.start
          : solutionDocTop - metrics.headerHeight;
        const solutionHoldStart = solutionPin
          ? solutionPin.start +
            SOLUTION_HOLD_FRAC() * (solutionPin.end - solutionPin.start)
          : solutionAtHeader;
        const solutionHoldEnd = solutionPin
          ? solutionPin.end
          : Math.max(
              solutionAtHeader,
              solutionDocTop + solutionHeight - window.innerHeight,
            );
        const carouselStartY = solutionHoldStart;
        const count = solutionCards.length;
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const restCornerX = solutionCardsLeft;
        const S = solutionVisibleCount;
        const lastSlot = S - 1;
        // Belt path: top-LEFT corner position (viewport coords
        // while pinned) for belt index i. Mirrored from Problem.
        const beltCorner = (i: number) => {
          const circleX = (cornerY: number) => {
            const dyC = cornerY - metrics.headerHeight;
            const inside = solutionRc * solutionRc - dyC * dyC;
            // Below the end of the ring arc the circle gives 0; keep
            // resting cards 16px off the screen edge instead.
            return Math.max(16, inside > 0 ? Math.sqrt(inside) : 0);
          };
          if (i <= lastSlot) {
            const cornerY = solutionTopY0 + i * solutionPitch;
            return { x: circleX(cornerY), y: cornerY };
          }
          const f = clamp01(i - lastSlot);
          const slotY = solutionTopY0 + lastSlot * solutionPitch;
          const slotX = circleX(slotY);
          const gateX = -solutionCardWidth;
          // Gate staging point one card height below the last
          // slot: the entering card rises diagonally from below-left
          // into the slot, staying a full (1-f)*(pitch - card height)
          // below the card ahead of it, so the boxes can never
          // overlap. X lags mildly (power on the segment fraction)
          // so the card eases in from the left edge.
          const gateY = slotY + solutionCardHeight;
          const fx = Math.pow(f, 1.5);
          return {
            x: slotX + (gateX - slotX) * fx,
            y: slotY + (gateY - slotY) * f,
          };
        };
        // Card inner text from belt reveal progress (0 hidden,
        // 1 arrived): title unit swipes up first, then the
        // masked sentence lines. Pure function of the same belt
        // index as the box.
        const setCardText = (index: number, textLocal: number) => {
          const reveal = solutionCardReveals[index];
          if (!reveal) return;
          if (reveal.title) {
            gsap.set(reveal.title, {
              yPercent: (1 - textLocal) * 100,
              autoAlpha: textLocal,
            });
          }
          reveal.body.anim?.progress(clamp01((textLocal - 0.25) / 0.75));
        };
        // The one belt parameter u (pitches) as a pure function
        // of rendered scroll. Problem -> Solution hand-off:
        // reticle travels along top edge from right to left
        // (st1.end to solutionHoldStart). During this travel,
        // u goes -S -> 0 so cards emerge through the left gate
        // in data order. Intro hold keeps u = 0. Carousel steps
        // take u k-1 -> k over SOLUTION_STEP_VH.
        let u: number;
        if (y <= carouselStartY) {
          // During Problem -> Solution transition (reticle travel)
          const travel = Math.max(1, solutionHoldStart - st1.end);
          const p = gsap.utils.clamp(0, 1, (y - st1.end) / travel);
          u = -S + S * p;
        } else {
          // Carousel: one step per card, SOLUTION_STEP_VH of scroll
          // each, starting where the lead-in hold ends. After the
          // last card has left, the pin's lead-out hold remains.
          const carouselDist = Math.max(
            1,
            SOLUTION_STEP_VH * count * window.innerHeight,
          );
          const cp = clamp01((y - carouselStartY) / carouselDist);
          const stepFloat = cp * count;
          const step = Math.min(count - 1, Math.floor(stepFloat));
          const localU = clamp01(stepFloat - step);
          u = step + localU;
        }
        const clipTopAbs = solutionTopY0 - CHALLENGE_REST_GAP_PX;
        const lastSolState = new Map<
          number,
          { x: number; y: number; a: number }
        >();
        solutionCards.forEach((card, index) => {
          const i = index - u;
          const corner = beltCorner(i);
          // The card is invisible only while parked at G beyond
          // the gate (i >= S) or fully above the clip top; on
          // the belt itself it is opaque (no box fade).
          const onBelt = i < S && corner.y + solutionCardHeight > clipTopAbs;
          const nx = snapPx(corner.x - restCornerX);
          const ny = snapPx(
            corner.y -
              (solutionTopY0 +
                (solutionRestTops[index] ?? index * solutionPitch)),
          );
          const na = onBelt ? 1 : 0;
          const prev = lastSolState.get(index);
          if (prev && prev.x === nx && prev.y === ny && prev.a === na) {
            return;
          }
          lastSolState.set(index, { x: nx, y: ny, a: na });
          gsap.set(card, {
            x: nx,
            y: ny,
            autoAlpha: na,
          });
          // Text reveal over the last pitch of travel to the
          // card's final slot (slot_j = its rest slot, or the
          // last slot for cards that enter in the carousel).
          const slotJ = Math.min(index, lastSlot);
          setCardText(index, clamp01(1 - (i - slotJ)));
        });
      };
      gsap.ticker.add(syncSolutionCards);
      extraCleanups.push(() => gsap.ticker.remove(syncSolutionCards));

      // Section backgrounds: one fixed layer (page tone below, alt
      // tone above), crossfaded by opacity only and scrubbed with
      // scroll. Every boundary uses the reference fade (FADE_SHARE
      // of its travel, FADE_EASE): travel runs from the end of the
      // outgoing section's hold to the start of the incoming
      // section's hold (the 0.72 label of its pin), or to the
      // point where its top reaches the header bottom when it has
      // no hold. Hero -> proof is the reference itself: travel is
      // pin-1 progress 0.30-0.72, so the ramp is exactly the old
      // 0.30-0.65 opacity clamp. A pure function of scrollY: fully
      // reversible, no snap, no timers. This replaces the old
      // proof-section layer, which scrolled off with the stage and
      // cut straight to white at the proof -> problem boundary.
      const syncSectionBackgrounds = () => {
        if (!fadeBoundaries) return;
        const y = window.scrollY;
        let alt = 0; // hero tone: page
        for (const boundary of fadeBoundaries) {
          const travel = Math.max(1, boundary.end - boundary.start);
          const p = FADE_EASE(
            clamp01((y - boundary.start) / (FADE_SHARE * travel)),
          );
          alt += (boundary.toneAlt ? 1 : 0 - alt) * p;
        }
        gsap.set(altToneEl, { opacity: alt });
      };
      gsap.ticker.add(syncSectionBackgrounds);
      extraCleanups.push(() => gsap.ticker.remove(syncSectionBackgrounds));
    }, stage);

    // Measure after the refresh completes (never at refreshInit,
    // before the pinned/smoothed layout settles).
    ScrollTrigger.addEventListener("refresh", syncReticleGeometry);

    const onResize = () => {
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", applyGoverning, { passive: true });
    document.fonts.ready.then(() => {
      if (!active) return;
      ScrollTrigger.refresh();
    });

    ScrollTrigger.refresh();
    // Jump the governing timeline directly to its state at scroll
    // 0 (HOLD A). Pin 2 is not seeked: its start state is pin 1's
    // end state and must not render while pin 1 is on screen.
    syncTimelines();

    // Refresh ScrollTrigger when FAQ details open/close to keep smooth scroll height accurate
    if (faqSection) {
      const handleFaqToggle = () => {
        if (smoother) {
          requestAnimationFrame(() => {
            ScrollTrigger.refresh();
            syncTimelines();
          });
        }
      };
      faqSection.addEventListener("toggle", handleFaqToggle);
      extraCleanups.push(() =>
        faqSection.removeEventListener("toggle", handleFaqToggle),
      );
    }

    builtCleanup = () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", applyGoverning);
      ScrollTrigger.removeEventListener("refresh", syncReticleGeometry);
      context.revert();
      proofSplit.revert();
      problemSplit.revert();
      proofEyebrowSplit.revert();
      problemEyebrowSplit.revert();
      lineSplits.forEach((split) => split.revert());
      holdSplits.forEach((split) => split.revert());
      bgLayer.remove();
      faqSection.style.minHeight = "";
      clearReticleWrapperStyles();
      stage.style.removeProperty("--proof-cards-dx");
      stage.style.removeProperty("--proof-cards-width");
      stage.style.removeProperty("--reticle-ring-radius");
      proofCards.forEach((card) =>
        card.style.removeProperty("--proof-card-offset"),
      );
      problem.style.removeProperty("--challenge-card-width");
      problem.style.removeProperty("--challenge-clip-top");
      problemStack.style.marginLeft = "";
      solutionSection.style.removeProperty("--solution-card-width");
      solutionSection.style.removeProperty("--solution-clip-top");
      solutionStack.style.marginLeft = "";
      if (reticleWrapper.parentNode === fixedLayer) {
        fixedLayer.removeChild(reticleWrapper);
        stage.appendChild(reticleWrapper);
      }
      fixedLayer.remove();
      stage.classList.remove("is-staged", "is-prestaged");
      problem.classList.remove("is-staged");
      solutionSection.classList.remove("is-staged");
      holdSections.forEach((section) => section.classList.remove("is-staged"));
      pinnedByEl.clear();
      document.documentElement.style.removeProperty("--hero-header-height");
      // Remove classes added for ScrollSmoother
      document.documentElement.classList.remove("has-smooth-scroll");
      header.classList.remove("is-staged-active");
      // Kill ScrollSmoother and restore DOM
      smoother?.kill();
      smoother = null;
      if (main && smoothContent) {
        while (smoothContent.firstChild) {
          main.appendChild(smoothContent.firstChild);
        }
        smoothWrapper.remove();
      }
      // Run extra cleanups
      extraCleanups.forEach((fn) => fn());
    };
  };

  // Build only once layout and fonts are stable: two animation
  // frames after document.fonts.ready. Until then the
  // pre-build state above already shows HOLD A.
  //
  // Browsers can apply a restored scroll position after the
  // synchronous scrollTo(0, 0) above (and after `load`), so until
  // the build runs, any scroll away from the top is pulled back.
  // The build itself starts at scroll 0, so pre-build scrolling
  // would be discarded either way.
  const holdAtTopUntilBuild = () => {
    if (active && !builtCleanup && window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }
  };
  window.addEventListener("scroll", holdAtTopUntilBuild, {
    passive: true,
  });
  window.addEventListener("load", holdAtTopUntilBuild);

  document.fonts.ready.then(() => {
    if (!active) return;
    requestAnimationFrame(() => {
      if (!active) return;
      requestAnimationFrame(() => {
        if (!active) return;
        build();
      });
    });
  });

  return () => {
    active = false;
    builtCleanup?.();
    window.removeEventListener("scroll", holdAtTopUntilBuild);
    window.removeEventListener("load", holdAtTopUntilBuild);
    stage.classList.remove("is-prestaged", "is-staged");
    problem.classList.remove("is-staged");
    holdSections.forEach((section) => section.classList.remove("is-staged"));
    document.documentElement.style.scrollBehavior = previousScrollBehavior;
    document.documentElement.style.removeProperty("--hero-header-height");
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "auto";
    }
    ScrollTrigger.clearScrollMemory();
  };
});

mm.add(fallbackQuery, () => {
  const proof = document.querySelector<HTMLElement>(
    "[data-section='social-proof']",
  );
  return proof ? setupProofFallback(proof) : undefined;
});

mm.add("(prefers-reduced-motion: no-preference)", () => {
  const splits: SplitText[] = [];

  gsap.utils
    .toArray<HTMLElement>(".section, .footer-section")
    .forEach((section) => {
      if (section.closest("[data-hero-stage]")) return;
      // Skip sections the staged build controls (problem intro and
      // the hold sections' scrubbed reveals)
      if (section.classList.contains("is-staged")) return;

      const eyebrows = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='eyebrow']"),
      );
      const headings = gsap.utils
        .toArray<HTMLElement>(
          section.querySelectorAll(
            "h1, h2, [data-ix='heading'], [data-ix='lead']",
          ),
        )
        .filter((element) => !element.closest("[data-ix='large'], .card"));
      const large = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='large']"),
      );
      const small = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='small']"),
      );
      const dividers = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='divider']"),
      );
      const timeline = gsap.timeline({
        defaults: { ease: EASE },
        scrollTrigger: { trigger: section, start: "top 80%", once: true },
      });

      if (eyebrows.length) {
        const eyebrowWords = eyebrows.flatMap((element) => {
          const split = SplitText.create(element, {
            type: "words",
            aria: "none",
          });
          splits.push(split);
          return split.words as HTMLElement[];
        });
        timeline.from(
          eyebrowWords,
          {
            autoAlpha: 0,
            yPercent: 115,
            duration: 0.8,
            stagger: { amount: 0.8 },
            ease: "none",
          },
          0,
        );
      }

      if (headings.length) {
        const words = headings.flatMap((element) => {
          const split = SplitText.create(element, {
            type: "words",
            aria: element.matches("h1, h2, h3, h4, h5, h6") ? "auto" : "none",
          });
          splits.push(split);
          return split.words as HTMLElement[];
        });
        timeline.from(
          words,
          {
            autoAlpha: 0,
            yPercent: 115,
            duration: 0.8,
            stagger: { amount: 0.8 },
            ease: "none",
          },
          0,
        );
      }

      if (large.length) {
        timeline.from(
          large,
          {
            autoAlpha: 0,
            y: 36,
            duration: 0.7,
            stagger: { each: 0.15 },
            clearProps: "opacity,visibility,transform",
          },
          0.6,
        );
      }

      if (small.length) {
        timeline.from(
          small,
          {
            autoAlpha: 0,
            y: 24,
            duration: 0.7,
            stagger: { each: 0.15 },
            clearProps: "opacity,visibility,transform",
          },
          0.6,
        );
      }

      if (dividers.length) {
        timeline.from(
          dividers,
          { autoAlpha: 0, duration: 0.75, ease: "power1.out" },
          1.2,
        );
      }
    });

  gsap.utils.toArray<HTMLElement>("[data-pipeline]").forEach((row) => {
    const steps = row.querySelectorAll<HTMLElement>("[data-step]");
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: row, start: "top 75%", once: true },
    });
    steps.forEach((step, index) =>
      timeline.add(() => step.classList.add("is-lit"), 1 + index * 0.35),
    );
  });

  return () => splits.forEach((split) => split.revert());
});
