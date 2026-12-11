import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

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
  // Disable scroll restoration so we always start at the top
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  ScrollTrigger.clearScrollMemory();

  const stage = document.querySelector<HTMLElement>("[data-hero-stage]");
  const hero = stage?.querySelector<HTMLElement>("[data-section='hero']");
  const proof = stage?.querySelector<HTMLElement>(
    "[data-section='social-proof']",
  );
  const problem = document.querySelector<HTMLElement>(
    "[data-section='problem']",
  );
  const reticleWrapper = stage?.querySelector<HTMLElement>("[data-hero-bg]");
  const reticle = reticleWrapper?.querySelector<HTMLElement>(".scope");
  const heroText = stage
    ? gsap.utils.toArray<HTMLElement>(
        stage.querySelectorAll("[data-hero-fade]"),
      )
    : [];
  const proofEyebrow = proof?.querySelector<HTMLElement>(
    "[data-proof-eyebrow]",
  );
  const proofHeading = proof?.querySelector<HTMLElement>(
    "[data-proof-heading]",
  );
  const proofCards = proof?.querySelectorAll<HTMLElement>("[data-proof-card]");
  const proofBackground = proof?.querySelector<HTMLElement>("[data-proof-bg]");
  const problemEyebrow = problem?.querySelector<HTMLElement>(
    "[data-ix='eyebrow']",
  );
  const problemHeading = problem?.querySelector<HTMLElement>("h2");
  const problemLead = problem?.querySelector<HTMLElement>("[data-ix='lead']");
  const problemCards =
    problem?.querySelectorAll<HTMLElement>("[data-ix='large']");

  if (
    !stage ||
    !hero ||
    !proof ||
    !reticleWrapper ||
    !reticle ||
    !proofEyebrow ||
    !proofHeading ||
    !proofCards ||
    !proofBackground ||
    !problem ||
    !problemEyebrow ||
    !problemHeading ||
    !problemLead
  ) {
    return;
  }

  // ============================================================
  // SETUP: Measure reticle BEFORE moving to fixed layer
  // ============================================================

  // Measure reticle's natural position in hero (before any transforms/moves)
  const heroReticleBounds = reticleWrapper.getBoundingClientRect();

  // Create fixed layer container (added to body, not inside stage)
  const fixedLayer = document.createElement("div");
  fixedLayer.className = "hero-stage__fixed-layer";
  fixedLayer.style.display = "none"; // Hidden until staged mode is confirmed
  document.body.appendChild(fixedLayer);

  // Move reticle wrapper into fixed layer
  fixedLayer.appendChild(reticleWrapper);
  fixedLayer.style.display = "block";

  // Position wrapper to exactly match hero reticle's natural rect
  // (prevents jump when toggling .is-staged)
  reticleWrapper.style.width = `${heroReticleBounds.width}px`;
  reticleWrapper.style.height = `${heroReticleBounds.height}px`;
  reticleWrapper.style.left = `${heroReticleBounds.left}px`;
  reticleWrapper.style.top = `${heroReticleBounds.top}px`;

  stage.classList.add("is-staged");

  // Mark problem section as staged so generic reveal skips its intro elements
  problem.classList.add("is-staged");

  // Verify all proof elements fit within the stage
  const stageBounds = stage.getBoundingClientRect();
  const proofElements = [proofEyebrow, proofHeading, ...proofCards];
  const fits = proofElements.every((element) => {
    const bounds = element.getBoundingClientRect();
    return (
      bounds.top >= stageBounds.top - 1 &&
      bounds.bottom <= stageBounds.bottom + 1
    );
  });

  if (!fits) {
    // Cleanup
    document.body.removeChild(fixedLayer);
    stage.classList.remove("is-staged");
    problem.classList.remove("is-staged");
    stage.appendChild(reticleWrapper); // Move back
    return setupProofFallback(proof);
  }

  // Use the pre-measured hero bounds (not post-move bounds)
  const reticleBounds = heroReticleBounds;

  // Split proof heading for word-by-word reveal
  const proofSplit = SplitText.create(proofHeading, {
    type: "words",
    aria: "auto",
  });
  const proofWords = proofSplit.words as HTMLElement[];

  // Split problem heading for word-by-word reveal
  const problemSplit = SplitText.create(problemHeading, {
    type: "words",
    aria: "auto",
  });
  const problemWords = problemSplit.words as HTMLElement[];

  const reticleOpacity = Number.parseFloat(getComputedStyle(reticle).opacity);

  // ============================================================
  // SET START STATES (immediateRender equivalent via gsap.set)
  // Must happen AFTER layout is stable, BEFORE ScrollTrigger creation
  // ============================================================
  gsap.set(heroText, { autoAlpha: 1, y: 0 });
  gsap.set(reticleWrapper, {
    x: 0,
    y: 0,
    scale: 1,
    opacity: reticleOpacity,
    transformOrigin: "center center",
  });
  gsap.set(proofBackground, { opacity: 0 });
  gsap.set(proofEyebrow, { autoAlpha: 0, y: 28 });
  gsap.set(proofWords, { autoAlpha: 0, y: 32 });
  gsap.set(proofCards, { autoAlpha: 0, y: 40 });
  // Problem intro elements start hidden (only staged timeline controls them)
  gsap.set(problemEyebrow, { autoAlpha: 0, y: 28 });
  gsap.set(problemWords, { autoAlpha: 0, y: 32 });
  gsap.set(problemLead, { autoAlpha: 0, y: 24 });
  gsap.set(problemCards, { autoAlpha: 0, y: 40 });

  // Scroll to top immediately
  window.scrollTo(0, 0);

  // ============================================================
  // CREATE TIMELINES & SCROLLTRIGGERS
  // ============================================================

  const context = gsap.context(() => {
    // ============================================================
    // PIN 1: Hero + Proof stage
    // ============================================================
    const pin1 = ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      end: "+=300%",
      pin: true,
      pinSpacing: true,
      scrub: 0.8,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    });

    // Master timeline for Pin 1 (Hero -> Proof)
    const tl1 = gsap.timeline({
      scrollTrigger: {
        trigger: stage,
        start: "top top",
        end: "+=300%",
        scrub: 0.8,
        pin: false, // Pin handled by separate ScrollTrigger
        invalidateOnRefresh: true,
      },
    });

    // Labels for HOLD A (hero) and HOLD B (proof)
    tl1.add("hero", 0);
    tl1.add("toProof", 0.3);
    tl1.add("proof", 0.75);

    // Hero text fades out and lifts
    tl1.fromTo(
      heroText,
      { autoAlpha: 1, y: 0 },
      {
        autoAlpha: 0,
        y: (index) => -40 - index * 5,
        duration: 0.3,
        stagger: 0.015,
        ease: "none",
      },
      0,
    );

    // Reticle: scale up and move to bottom-right corner of viewport
    // Starts AFTER hero text fade completes (0.3) - must not move during hero-text-out
    tl1.fromTo(
      reticleWrapper,
      {
        x: 0,
        y: 0,
        scale: 1,
        opacity: reticleOpacity,
        transformOrigin: "center center",
      },
      {
        x: () =>
          window.innerWidth - (reticleBounds.left + reticleBounds.width / 2),
        y: () =>
          window.innerHeight - (reticleBounds.top + reticleBounds.height / 2),
        scale: 2.2,
        opacity: reticleOpacity * 0.55,
        duration: 0.5,
        ease: "none",
      },
      0.3,
    );

    // Proof background fades in (white -> grey)
    tl1.fromTo(
      proofBackground,
      { opacity: 0 },
      { opacity: 1, duration: 0.65, ease: "none" },
      0.2,
    );

    // Proof eyebrow appears
    tl1.fromTo(
      proofEyebrow,
      { autoAlpha: 0, y: 28 },
      { autoAlpha: 1, y: 0, duration: 0.12, ease: "none" },
      0.35,
    );

    // Proof heading word-by-word
    tl1.fromTo(
      proofWords,
      { autoAlpha: 0, y: 32 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.14,
        stagger: 0.025,
        ease: "none",
      },
      0.45,
    );

    // Proof cards stagger up
    tl1.fromTo(
      proofCards,
      { autoAlpha: 0, y: 40 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.2,
        stagger: 0.08,
        ease: "none",
      },
      0.65,
    );

    // ============================================================
    // PIN 2: Problem section
    // ============================================================
    const pin2 = ScrollTrigger.create({
      trigger: problem,
      start: "top top",
      end: "+=80%",
      pin: true,
      pinSpacing: true,
      scrub: 0.8,
      invalidateOnRefresh: true,
    });

    // Master timeline for Pin 2 (Proof -> Problem)
    const tl2 = gsap.timeline({
      scrollTrigger: {
        trigger: problem,
        start: "top top",
        end: "+=80%",
        scrub: 0.8,
        pin: false, // Pin handled by separate ScrollTrigger
        invalidateOnRefresh: true,
      },
    });

    // Labels for HOLD C (problem intro)
    tl2.add("problemIn", 0);
    tl2.add("problemHold", 0.6);

    // Proof background fades out (grey -> white)
    tl2.fromTo(
      proofBackground,
      { opacity: 1 },
      { opacity: 0, duration: 1, ease: "none" },
      0,
    );

    // Proof text and cards fade out and lift up
    tl2.fromTo(
      [proofEyebrow, proofHeading, ...proofCards],
      { autoAlpha: 1, y: 0 },
      {
        autoAlpha: 0,
        y: -30,
        duration: 1,
        stagger: 0.05,
        ease: "none",
      },
      0,
    );

    // Reticle: shrinks and fades, moves up right edge to problem top-right corner
    tl2.fromTo(
      reticleWrapper,
      {
        scale: 2.2,
        opacity: reticleOpacity * 0.55,
      },
      {
        // Move center to problem section's top-right corner
        x: () => {
          const r = reticleWrapper.getBoundingClientRect();
          const prob = problem.getBoundingClientRect();
          // Center should be at problem's top-right
          const targetX = prob.right - window.innerWidth / 2;
          return targetX - (r.left + r.width / 2);
        },
        y: () => {
          const r = reticleWrapper.getBoundingClientRect();
          const prob = problem.getBoundingClientRect();
          // Center should be at problem's top (just under header)
          const targetY = prob.top + 60; // Account for header height
          return targetY - (r.top + r.height / 2);
        },
        scale: 1.8,
        opacity: reticleOpacity * 0.3,
        duration: 1,
        ease: "none",
      },
      0,
    );

    // Problem eyebrow appears
    tl2.fromTo(
      problemEyebrow,
      { autoAlpha: 0, y: 28 },
      { autoAlpha: 1, y: 0, duration: 0.3, ease: "none" },
      0.1,
    );

    // Problem H2 word-by-word
    tl2.fromTo(
      problemWords,
      { autoAlpha: 0, y: 32 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.4,
        stagger: 0.03,
        ease: "none",
      },
      0.2,
    );

    // Problem lead appears
    tl2.fromTo(
      problemLead,
      { autoAlpha: 0, y: 24 },
      { autoAlpha: 1, y: 0, duration: 0.35, ease: "none" },
      0.4,
    );

    // Problem cards keep their existing once-only reveals (handled by reduced-motion matchMedia)
    // They are excluded from the generic reveal in staged mode

    // After problemHold, reticle fades out and moves up with page
    tl2.fromTo(
      reticleWrapper,
      { autoAlpha: 1 },
      { autoAlpha: 0, visibility: "hidden", duration: 0.5, ease: "none" },
      "problemHold+=0.4",
    );

    // ============================================================
    // SCROLL SNAPPING
    // ============================================================
    const snapToLabels = (st: ScrollTrigger) => {
      const labels = Object.keys(st.vars.timeline?.labels || {});
      if (!labels.length) return undefined;
      return {
        snapTo: (progress: number) => {
          const labelProgress = labels.map(
            (label) => st.vars.timeline?.labels?.[label] || 0,
          );
          return gsap.utils.snap(labelProgress, progress);
        },
        duration: { min: 0.25, max: 0.7 },
        delay: 0.12,
        ease: "power1.inOut",
      };
    };

    // Apply snapping to both pins
    pin1.vars.snapTo = snapToLabels(pin1);
    pin2.vars.snapTo = snapToLabels(pin2);

    // Force timelines to progress 0 before first paint (prevents start frame glitch)
    tl1.progress(0);
    tl2.progress(0);
  }, stage);

  const removeRefresh = registerRefresh();
  let fallbackCleanup: (() => void) | undefined;
  let active = true;

  // Ensure start frame is correct after fonts load
  document.fonts.ready.then(() => {
    if (!active) return;
    ScrollTrigger.refresh();
    window.scrollTo(0, 0); // Force scroll to top
    const updatedStageBounds = stage.getBoundingClientRect();
    const stillFits = proofElements.every((element) => {
      const bounds = element.getBoundingClientRect();
      return (
        bounds.top >= updatedStageBounds.top - 1 &&
        bounds.bottom <= updatedStageBounds.bottom + 1
      );
    });
    if (stillFits) return;

    // Cleanup on fallback
    context.revert();
    stage.classList.remove("is-staged");
    problem.classList.remove("is-staged");
    document.body.removeChild(fixedLayer);
    stage.appendChild(reticleWrapper); // Move back to stage
    fallbackCleanup = setupProofFallback(proof);
  });

  return () => {
    active = false;
    fallbackCleanup?.();
    context.revert();
    proofSplit.revert();
    problemSplit.revert();
    stage.classList.remove("is-staged");
    problem.classList.remove("is-staged");
    removeRefresh();
    // Restore scroll restoration
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "auto";
    }
    ScrollTrigger.clearScrollMemory();
    // Cleanup fixed layer
    if (fixedLayer.parentNode) {
      fixedLayer.parentNode.removeChild(fixedLayer);
    }
    // Move reticle back to stage if still in fixed layer
    if (reticleWrapper.parentNode === fixedLayer) {
      fixedLayer.removeChild(reticleWrapper);
      stage.appendChild(reticleWrapper);
    }
  };
});

mm.add(fallbackQuery, () => {
  const proof = document.querySelector<HTMLElement>(
    "[data-section='social-proof']",
  );
  return proof ? setupProofFallback(proof) : undefined;
});

mm.add("(prefers-reduced-motion: no-preference)", () => {
  const nav = document.querySelector<HTMLElement>("[data-nav]");
  if (nav) {
    gsap.from(nav, {
      autoAlpha: 0,
      scale: 0.9,
      duration: 0.6,
      delay: 0.3,
      ease: EASE,
    });
  }

  const splits: SplitText[] = [];

  gsap.utils
    .toArray<HTMLElement>(".section, .footer-section")
    .forEach((section) => {
      if (section.closest("[data-hero-stage]")) return;
      // Skip problem section intro elements when staged (controlled by tl2)
      if (section.matches("[data-section='problem'].is-staged")) return;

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
        timeline.from(
          eyebrows,
          { autoAlpha: 0, scale: 0.9, duration: 0.8, stagger: { amount: 0.8 } },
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
          { autoAlpha: 0, scale: 0.9, duration: 0.8, stagger: { amount: 0.8 } },
          0,
        );
      }

      if (large.length) {
        timeline.from(
          large,
          {
            autoAlpha: 0,
            scale: 0.9,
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
            scale: 0.8,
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
