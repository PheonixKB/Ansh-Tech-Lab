// ============================================================
// Animation Main Entry Point
// ============================================================

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollSmoother } from "gsap/ScrollSmoother";

import { stageQuery, fallbackQuery } from "./constants";
import type {
  AnimationContext,
  ElementRefs,
  SplitCollections,
  RevealCollections,
  TimelineRefs,
  HoldStage,
  CardLayout,
  FadeCache,
  StageMetrics,
  ReticleTargetRefs,
} from "./types";
import {
  cssNumber,
  registerRefresh,
  cornerPoint,
  makeLineReveal,
  noLineReveal,
  contentHeightOf,
} from "./utils";
import {
  syncProofCards,
  syncChallengeLayout,
  syncSolutionLayout,
} from "./layout";
import {
  buildMainTimelines,
  buildHoldTimelines,
  buildPipelineHighlight,
} from "./timelines";
import {
  applyGoverning,
  syncTimelines,
  rebuildFadeCache,
  seekProofCardLines,
  seekProblemLead,
  hideProblemIntro,
} from "./rendering";
import {
  createProofBackgroundTicker,
  createChallengeCarouselTicker,
  createSolutionCarouselTicker,
  createReticleGlueTicker,
  createBackgroundFadeTicker,
} from "./tickers";
import { setupProofFallback, setupSectionRevealFallback } from "./fallbacks";
import {
  CHALLENGE_STEP_VH,
  CHALLENGE_TAIL_VH,
  SOLUTION_STEP_VH,
  SOLUTION_LEAD_IN_VH,
  SOLUTION_LEAD_OUT_VH,
  SOLUTION_BG_TRANSITION_END_FRAC,
  SOLUTION_TEXT_REVEAL_DELAY,
  HANDOFF_VH,
  INTRO_VH,
  BASE_PIN_VH,
  SECTION_HOLD_END,
  PROOF_CORNER,
  HERO_RETICLE_SIZE,
  PROOF_RETICLE_SIZE,
  RING_OUTER_UNITS,
  SIZE_REF_PX,
  CHALLENGE_REST_GAP_PX,
  RING_CLEARANCE_PX,
  PROOF_SCALE_MAX,
  PROBLEM_SCALE_VISUAL,
  EASE,
} from "./constants";

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger, SplitText, ScrollToPlugin, ScrollSmoother);

// ------------------------------------------------------------
// Main Animation Setup
// ------------------------------------------------------------
export const initAnimations = (): (() => void) => {
  let active = true;
  let builtCleanup: (() => void) | undefined;
  let smoother: ScrollSmoother | null = null;

  // State containers
  const timelines: TimelineRefs = {
    tl1: null,
    tl2: null,
    st1: null,
    allStages: null,
    holdStages: [],
    pinnedByEl: new Map(),
  };

  const splits: SplitCollections = {
    proofSplit: null as any,
    proofEyebrowSplit: null as any,
    problemSplit: null as any,
    problemEyebrowSplit: null as any,
    solutionSplit: null as any,
    solutionEyebrowSplit: null as any,
    lineSplits: [],
    holdSplits: [],
  };

  const fadeCache: FadeCache = {
    fadeBoundaries: null,
    solutionDocTop: 0,
    solutionHeight: 0,
  };

  const reticleTargetRefs = new Set<HTMLElement>();

  const cleanups: (() => void)[] = [];

  // Layout state
  const challengeLayout: CardLayout = {
    pitch: 234,
    visibleCount: 3,
    cardWidth: 0,
    cardHeight: 210,
    cardsLeft: 0,
    rc: 0,
    topY0: 0,
    restTops: [],
  };

  const solutionLayout: CardLayout = {
    pitch: 234,
    visibleCount: 3,
    cardWidth: 0,
    cardHeight: 210,
    cardsLeft: 0,
    rc: 0,
    topY0: 0,
    restTops: [],
  };

  // Metrics
  let metrics: StageMetrics = {
    headerHeight: 0,
    reticleSize: 0,
    startCx: 0,
    startCy: 0,
    ringRadiusPx: 0,
    proofScale: 0,
    problemScale: 0,
  };

  const mm = gsap.matchMedia();

  // Staged animation (desktop, prefers-reduced-motion: no-preference)
  mm.add(stageQuery, (context) => {
    const ctx = context as any;

    // Query elements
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

    const animationCtx: AnimationContext = {
      stage,
      hero,
      proof,
      problem,
      solutionSection,
      howSection,
      partnersSection,
      faqSection,
      ctaSection,
      reticleWrapper,
      reticle,
      header,
    };

    // Element references
    const refs: ElementRefs = {
      heroText: gsap.utils.toArray<HTMLElement>(
        stage.querySelectorAll("[data-hero-fade]"),
      ),
      proofEyebrow: proof.querySelector<HTMLElement>("[data-proof-eyebrow]")!,
      proofHeading: proof.querySelector<HTMLElement>("[data-proof-heading]")!,
      proofCards: gsap.utils.toArray<HTMLElement>(
        proof.querySelectorAll("[data-proof-card]"),
      ),
      proofBackground: proof.querySelector<HTMLElement>("[data-proof-bg]")!,
      problemEyebrow: problem.querySelector<HTMLElement>(
        "[data-ix='eyebrow']",
      )!,
      problemHeading: problem.querySelector<HTMLElement>("h2")!,
      problemLead: problem.querySelector<HTMLElement>("[data-ix='lead']")!,
      problemCards: gsap.utils.toArray<HTMLElement>(
        problem.querySelectorAll("[data-ix='large']"),
      ),
      problemViewport: problem.querySelector<HTMLElement>(
        ".challenge-viewport",
      )!,
      problemStack: problem.querySelector<HTMLElement>(".challenge-stack")!,
      solutionEyebrow: solutionSection.querySelector<HTMLElement>(
        "[data-ix='eyebrow']",
      )!,
      solutionEyebrowWords: [] as HTMLElement[],
      solutionCards: gsap.utils.toArray<HTMLElement>(
        solutionSection.querySelectorAll("[data-ix='large']"),
      ),
      solutionHeading: solutionSection.querySelector<HTMLElement>("h2")!,
      solutionLead:
        solutionSection.querySelector<HTMLElement>("[data-ix='lead']")!,
      solutionViewport:
        solutionSection.querySelector<HTMLElement>(".solution-viewport")!,
      solutionStack:
        solutionSection.querySelector<HTMLElement>(".solution-stack")!,
    };

    // Validate required elements
    if (
      !refs.proofEyebrow ||
      !refs.proofHeading ||
      !refs.proofBackground ||
      !refs.problemEyebrow ||
      !refs.problemHeading ||
      !refs.problemLead ||
      !refs.problemViewport ||
      !refs.problemStack ||
      !refs.solutionEyebrow ||
      !refs.solutionHeading ||
      !refs.solutionLead ||
      !refs.solutionViewport ||
      !refs.solutionStack
    ) {
      return;
    }

    // ------------------------------------------------------------
    // Synchronous pre-build state
    // ------------------------------------------------------------
    const previousScrollBehavior =
      document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    ScrollTrigger.clearScrollMemory();
    window.scrollTo(0, 0);
    stage.classList.add("is-prestaged");
    problem.classList.add("is-staged");
    const holdSections = [solutionSection, howSection, faqSection, ctaSection];
    holdSections.forEach((section) => section.classList.add("is-staged"));

    // Metrics measurement
    const measureMetrics = (): StageMetrics => {
      const headerHeight = header.getBoundingClientRect().height;
      const heroRect = hero.getBoundingClientRect();
      const reticleSize = PROOF_RETICLE_SIZE;

      const heroReticleHalf = HERO_RETICLE_SIZE / 2;
      const visualCenterX =
        window.innerWidth >= 1280
          ? heroRect.right - heroRect.width * 0.02 - heroReticleHalf
          : heroRect.right + 120 - heroReticleHalf;

      const vw = document.documentElement.clientWidth || window.innerWidth;
      const ringRadiusPx =
        (RING_OUTER_UNITS / 600) * reticleSize * (vw / SIZE_REF_PX);
      const proofScale =
        (ringRadiusPx * 600) / (RING_OUTER_UNITS * reticleSize);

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

    metrics = measureMetrics();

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

    // Hold stages configuration
    const holdStages: HoldStage[] = [
      {
        el: solutionSection,
        toneAlt: true,
        fits: false,
        pin: null,
        tl: null,
        pinEnd: () =>
          `+=${
            (SOLUTION_LEAD_IN_VH +
              SOLUTION_STEP_VH * refs.solutionCards.length +
              SOLUTION_LEAD_OUT_VH) *
            window.innerHeight
          }px`,
      },
      { el: howSection, toneAlt: false, fits: false, pin: null, tl: null },
      { el: partnersSection, toneAlt: true, fits: false, pin: null, tl: null },
      { el: faqSection, toneAlt: false, fits: false, pin: null, tl: null },
      { el: ctaSection, toneAlt: true, fits: false, pin: null, tl: null },
    ];
    timelines.holdStages = holdStages;

    // Reticle opacity
    const reticleOpacity =
      Number.parseFloat(getComputedStyle(reticle).opacity) || 0.8;

    // Create ScrollSmoother
    const smoothWrapper = document.createElement("div");
    smoothWrapper.id = "smooth-wrapper";
    const smoothContent = document.createElement("div");
    smoothContent.id = "smooth-content";

    const main = document.querySelector("main");
    if (main) {
      while (main.firstChild) {
        smoothContent.appendChild(main.firstChild);
      }
      main.appendChild(smoothWrapper);
      smoothWrapper.appendChild(smoothContent);
    }

    document.documentElement.classList.add("has-smooth-scroll");
    header.classList.add("is-staged-active");

    smoother = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      smooth: 0.2,
      effects: false,
      smoothTouch: false,
      normalizeScroll: true,
      ignoreMobileResize: true,
    });

    // Anchor click handling
    const handleAnchorClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (target) {
        event.preventDefault();
        const stage = timelines.pinnedByEl.get(target as HTMLElement);
        if (stage?.pin) {
          smoother?.scrollTo(stage.pin.start + metrics.headerHeight, true);
        } else {
          smoother?.scrollTo(target, true, `top top+=${metrics.headerHeight}`);
        }
        history.pushState(null, "", href);
      }
    };
    document.addEventListener("click", handleAnchorClick);
    cleanups.push(() =>
      document.removeEventListener("click", handleAnchorClick),
    );

    // Focus handling
    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      const section = target.closest<HTMLElement>("[data-section]");
      if (!section) return;
      const stage = timelines.pinnedByEl.get(section);
      if (!stage?.pin) return;
      const y = window.scrollY;
      if (y >= stage.pin.start && y <= stage.pin.end) return;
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
    cleanups.push(() => document.removeEventListener("focusin", handleFocusIn));

    // Fixed layer for reticle
    const fixedLayer = document.createElement("div");
    fixedLayer.className = "hero-stage__fixed-layer";
    document.body.appendChild(fixedLayer);
    fixedLayer.appendChild(reticleWrapper);
    placeReticleWrapper();

    stage.classList.add("is-staged");

    // Verify proof elements fit
    const stageBounds = stage.getBoundingClientRect();
    const proofElements = [
      refs.proofEyebrow,
      refs.proofHeading,
      ...refs.proofCards,
      refs.problemEyebrow,
      refs.problemHeading,
      refs.problemLead,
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
      document.documentElement.style.removeProperty("--hero-header-height");
      smoother?.kill();
      smoother = null;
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

    // Section background layer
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

    // Fit rule for holds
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

    // SplitText setup
    const proofSplit = SplitText.create(refs.proofHeading, {
      type: "words",
      mask: "words",
      aria: "auto",
    });
    const proofWords = proofSplit.words as HTMLElement[];
    const problemSplit = SplitText.create(refs.problemHeading, {
      type: "words",
      mask: "words",
      aria: "auto",
    });
    const problemWords = problemSplit.words as HTMLElement[];

    const proofEyebrowSplit = SplitText.create(refs.proofEyebrow, {
      type: "words",
      mask: "words",
      aria: "none",
    });
    const proofEyebrowWords = proofEyebrowSplit.words as HTMLElement[];
    const problemEyebrowSplit = SplitText.create(refs.problemEyebrow, {
      type: "words",
      mask: "words",
      aria: "none",
    });
    const problemEyebrowWords = problemEyebrowSplit.words as HTMLElement[];

    // Line reveals
    const problemLeadReveal = refs.problemLead
      ? makeLineReveal(refs.problemLead, false)
      : noLineReveal;

    const proofCardReveals = refs.proofCards.map((card) => {
      const title = card.querySelector<HTMLElement>("h2");
      const body = card.querySelector<HTMLElement>("p");
      return {
        title: title ? makeLineReveal(title, true) : noLineReveal,
        body: body ? makeLineReveal(body, false) : noLineReveal,
      };
    });

    const problemCardReveals = refs.problemCards.map((card) => {
      const title = card.querySelector<HTMLElement>("a");
      const body = card.querySelector<HTMLElement>("p");
      return {
        title,
        body: body ? makeLineReveal(body, false) : noLineReveal,
      };
    });

    const solutionCardReveals = refs.solutionCards.map((card) => {
      const title = card.querySelector<HTMLElement>("a");
      const body = card.querySelector<HTMLElement>(".note__body");
      return {
        title,
        body: body ? makeLineReveal(body, false) : noLineReveal,
      };
    });

    const solutionLeadReveal = refs.solutionLead
      ? makeLineReveal(refs.solutionLead, false)
      : noLineReveal;

    const solutionSplit = SplitText.create(refs.solutionHeading, {
      type: "words",
      mask: "words",
      aria: "auto",
    });
    const solutionWords = solutionSplit.words as HTMLElement[];
    const solutionEyebrowSplit = SplitText.create(refs.solutionEyebrow, {
      type: "words",
      mask: "words",
      aria: "none",
    });
    const solutionEyebrowWords = solutionEyebrowSplit.words as HTMLElement[];
    refs.solutionEyebrowWords = solutionEyebrowWords;

    // Store splits for cleanup
    splits.proofSplit = proofSplit;
    splits.proofEyebrowSplit = proofEyebrowSplit;
    splits.problemSplit = problemSplit;
    splits.problemEyebrowSplit = problemEyebrowSplit;
    splits.solutionSplit = solutionSplit;
    splits.solutionEyebrowSplit = solutionEyebrowSplit;

    const reveals: RevealCollections = {
      proofWords,
      proofEyebrowWords,
      problemWords,
      problemEyebrowWords,
      solutionWords,
      solutionEyebrowWords,
      solutionEyebrow: refs.solutionEyebrow,
      solutionCards: refs.solutionCards,
      proofCardReveals,
      problemCardReveals,
      solutionCardReveals,
      problemLeadReveal,
      solutionLeadReveal,
      noLineReveal,
    };

    reticleTargetRefs.add(reticleWrapper);

    // ------------------------------------------------------------
    // Build Timelines
    // ------------------------------------------------------------
    const heroStartScale = 1 / PROOF_SCALE_MAX;
    buildMainTimelines(
      animationCtx,
      refs,
      reveals,
      splits,
      timelines,
      metrics,
      reticleOpacity,
      heroStartScale,
    );

    buildHoldTimelines(
      holdStages,
      solutionSection,
      howSection,
      faqSection,
      ctaSection,
      reveals,
      splits,
    );

    // Pipeline highlight
    const pipelineCleanup = buildPipelineHighlight();
    cleanups.push(pipelineCleanup);

    // ------------------------------------------------------------
    // Create Pins and ScrollTriggers
    // ------------------------------------------------------------
    // Pin 1: Hero -> Proof -> Problem
    const st1 = ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      end: () =>
        `+=${
          (BASE_PIN_VH +
            HANDOFF_VH +
            INTRO_VH +
            CHALLENGE_STEP_VH * refs.problemCards.length +
            CHALLENGE_TAIL_VH) *
          window.innerHeight
        }px`,
      pin: true,
      pinSpacing: true,
      anticipatePin: 1,
      onUpdate: (self) => {
        applyGoverning(
          timelines,
          fadeCache,
          metrics.headerHeight,
          refs.problemEyebrow,
          reveals.proofCardReveals,
          reveals.problemLeadReveal,
          reveals.problemWords,
          reveals.problemEyebrowWords,
          reticleTargetRefs,
        );
      },
      onRefreshInit: () => {
        // Clear pin spacer styles before refresh
      },
      onRefresh: () => {
        syncTimelines(timelines);
        rebuildFadeCache(
          fadeCache,
          timelines.allStages!,
          timelines.st1,
          solutionSection,
        );
      },
    });
    timelines.st1 = st1;

    // Build allStages array
    const allStages: any[] = [
      {
        el: solutionSection,
        toneAlt: true,
        fits: holdStages[0].fits,
        pin: holdStages[0].pin,
        tl: holdStages[0].tl,
      },
      {
        el: howSection,
        toneAlt: false,
        fits: holdStages[1].fits,
        pin: holdStages[1].pin,
        tl: holdStages[1].tl,
      },
      {
        el: partnersSection,
        toneAlt: true,
        fits: holdStages[2].fits,
        pin: holdStages[2].pin,
        tl: holdStages[2].tl,
      },
      {
        el: faqSection,
        toneAlt: false,
        fits: holdStages[3].fits,
        pin: holdStages[3].pin,
        tl: holdStages[3].tl,
      },
      {
        el: ctaSection,
        toneAlt: true,
        fits: holdStages[4].fits,
        pin: holdStages[4].pin,
        tl: holdStages[4].tl,
      },
    ];
    timelines.allStages = allStages;

    // Create pins for hold stages
    holdStages.forEach((hs, i) => {
      if (hs.fits) {
        const pin = ScrollTrigger.create({
          trigger: hs.el,
          start: "top top+=" + metrics.headerHeight,
          end: hs.pinEnd || SECTION_HOLD_END,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            applyGoverning(
              timelines,
              fadeCache,
              metrics.headerHeight,
              refs.problemEyebrow,
              reveals.proofCardReveals,
              reveals.problemLeadReveal,
              reveals.problemWords,
              reveals.problemEyebrowWords,
              reticleTargetRefs,
            );
          },
        });
        hs.pin = pin;
        allStages[i].pin = pin;
        timelines.pinnedByEl.set(hs.el, hs);
      }
    });

    // ------------------------------------------------------------
    // Create Tickers
    // ------------------------------------------------------------
    const proofBgTicker = createProofBackgroundTicker(
      refs.proofBackground,
      metrics,
      fadeCache,
      st1,
      () => fadeCache.fadeBoundaries,
    );
    proofBgTicker.start();
    cleanups.push(proofBgTicker.stop);

    const challengeCarouselTicker = createChallengeCarouselTicker({
      cards: refs.problemCards,
      viewport: refs.problemViewport,
      stack: refs.problemStack,
      layout: challengeLayout,
      metrics,
      st1,
    });
    challengeCarouselTicker.start();
    cleanups.push(challengeCarouselTicker.stop);

    const solutionCarouselTicker = createSolutionCarouselTicker({
      cards: refs.solutionCards,
      viewport: refs.solutionViewport,
      stack: refs.solutionStack,
      layout: solutionLayout,
      metrics,
      solutionStage: holdStages[0],
    });
    solutionCarouselTicker.start();
    cleanups.push(solutionCarouselTicker.stop);

    const reticleGlueTicker = createReticleGlueTicker({
      reticleWrapper,
      metrics,
      st1,
      fadeCache,
      solutionSection,
      holdStages,
      smoother,
      reticleOpacity,
    });
    reticleGlueTicker.start();
    cleanups.push(reticleGlueTicker.stop);

    const backgroundFadeTicker = createBackgroundFadeTicker({
      altToneEl,
      fadeCache,
    });
    backgroundFadeTicker.start();
    cleanups.push(backgroundFadeTicker.stop);

    // ------------------------------------------------------------
    // Sync Geometry on Refresh/Resize
    // ------------------------------------------------------------
    let syncQueued = false;
    const syncReticleGeometry = () => {
      if (syncQueued) return;
      syncQueued = true;
      requestAnimationFrame(() => {
        syncQueued = false;
        if (!active) return;
        metrics = measureMetrics();
        document.documentElement.style.setProperty(
          "--hero-header-height",
          `${metrics.headerHeight}px`,
        );
        syncProofCards(
          stage,
          proof,
          refs.proofCards,
          metrics,
          stage.classList.contains("is-staged"),
        );
        syncChallengeLayout(
          stage,
          problem,
          refs.problemViewport,
          refs.problemStack,
          refs.problemCards,
          refs.problemLead,
          metrics,
          stage.classList.contains("is-staged"),
          challengeLayout,
        );
        syncSolutionLayout(
          solutionSection,
          refs.solutionViewport,
          refs.solutionStack,
          refs.solutionCards,
          refs.solutionLead,
          metrics,
          stage.classList.contains("is-staged"),
          solutionLayout,
        );
        placeReticleWrapper();
        rebuildFadeCache(
          fadeCache,
          timelines.allStages!,
          timelines.st1,
          solutionSection,
        );
        syncTimelines(timelines);
        applyGoverning(
          timelines,
          fadeCache,
          metrics.headerHeight,
          refs.problemEyebrow,
          reveals.proofCardReveals,
          reveals.problemLeadReveal,
          reveals.problemWords,
          reveals.problemEyebrowWords,
          reticleTargetRefs,
        );
      });
    };

    // Listen for ScrollTrigger refresh
    ScrollTrigger.addEventListener("refresh", syncReticleGeometry);
    cleanups.push(() =>
      ScrollTrigger.removeEventListener("refresh", syncReticleGeometry),
    );

    // Initial sync
    syncReticleGeometry();

    // Cleanup function
    builtCleanup = () => {
      active = false;
      proofBgTicker.stop();
      challengeCarouselTicker.stop();
      solutionCarouselTicker.stop();
      reticleGlueTicker.stop();
      backgroundFadeTicker.stop();

      cleanups.forEach((fn) => fn());
      cleanups.length = 0;

      // Revert SplitText
      splits.lineSplits.forEach((split) => split.revert());
      splits.holdSplits.forEach((split) => split.revert());
      splits.proofSplit?.revert();
      splits.proofEyebrowSplit?.revert();
      splits.problemSplit?.revert();
      splits.problemEyebrowSplit?.revert();
      splits.solutionSplit?.revert();
      splits.solutionEyebrowSplit?.revert();

      // Kill ScrollTriggers
      st1?.kill();
      holdStages.forEach((hs) => hs.pin?.kill());

      // Kill ScrollSmoother
      smoother?.kill();
      smoother = null;

      // Restore DOM
      clearReticleWrapperStyles();
      if (reticleWrapper.parentNode === fixedLayer) {
        fixedLayer.removeChild(reticleWrapper);
        stage.appendChild(reticleWrapper);
      }
      fixedLayer.remove();
      stage.classList.remove("is-staged", "is-prestaged");
      problem.classList.remove("is-staged");
      holdSections.forEach((s) => s.classList.remove("is-staged"));
      document.documentElement.style.removeProperty("--hero-header-height");
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
      if ("scrollRestoration" in history) {
        history.scrollRestoration = "auto";
      }
      if (main && smoothContent) {
        while (smoothContent.firstChild) {
          main.appendChild(smoothContent.firstChild);
        }
        smoothWrapper.remove();
      }
      document.documentElement.classList.remove("has-smooth-scroll");
      header.classList.remove("is-staged-active");
      bgLayer.remove();

      ScrollTrigger.refresh();
    };
  });

  // Fallback animation (mobile, reduced motion)
  mm.add(fallbackQuery, () => {
    const proof = document.querySelector<HTMLElement>(
      "[data-section='social-proof']",
    );
    if (proof) {
      const fallbackCleanup = setupProofFallback(proof);
      cleanups.push(fallbackCleanup);
    }
    const sectionCleanup = setupSectionRevealFallback();
    cleanups.push(sectionCleanup);
  });

  // Return cleanup function
  return () => {
    if (builtCleanup) builtCleanup();
    mm.revert();
  };
};

// Auto-initialize on module load (runs after DOM parsing, like original)
if (typeof window !== "undefined") {
  initAnimations();
}
