// ============================================================
// Main Timelines (tl1, tl2) — Hero → Proof → Problem
// ============================================================

import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import type {
  ElementRefs,
  RevealCollections,
  SplitCollections,
  TimelineRefs,
  StageMetrics,
  AnimationContext,
} from "../types";
import {
  EASE,
  PROOF_CORNER,
  HERO_RETICLE_SIZE,
  PROOF_RETICLE_SIZE,
  BASE_PIN_VH,
  HANDOFF_VH,
  INTRO_VH,
  CHALLENGE_STEP_VH,
  CHALLENGE_TAIL_VH,
  SOLUTION_STEP_VH,
  SOLUTION_LEAD_IN_VH,
  SOLUTION_LEAD_OUT_VH,
  SOLUTION_BG_TRANSITION_END_FRAC,
  SOLUTION_TEXT_REVEAL_DELAY,
  SECTION_HOLD_END,
} from "../constants";
import { cornerPoint, makeLineReveal, noLineReveal } from "../utils";

export const buildMainTimelines = (
  ctx: AnimationContext,
  refs: ElementRefs,
  reveals: RevealCollections,
  splits: SplitCollections,
  timelines: TimelineRefs,
  metrics: StageMetrics,
  reticleOpacity: number,
  heroStartScale: number,
): void => {
  const {
    heroText,
    proofEyebrow,
    proofHeading,
    proofCards,
    proofBackground,
    problemEyebrow,
    problemHeading,
    problemLead,
    problemCards,
    solutionEyebrow,
    solutionHeading,
    solutionLead,
    solutionEyebrowWords,
    solutionCards,
  } = refs;

  const {
    proofWords,
    proofEyebrowWords,
    problemWords,
    problemEyebrowWords,
    solutionWords,
    proofCardReveals,
    problemCardReveals,
    solutionCardReveals,
    problemLeadReveal,
    solutionLeadReveal,
  } = reveals;

  // Use object reference to allow reassignment
  const tl1Ref = { current: timelines.tl1 };
  const tl2Ref = { current: timelines.tl2 };

  // Explicit start states. Hero visible; every staged element
  // hidden with autoAlpha (visibility hidden, not focusable).
  // WP5: Wrapper authored at proof size. Hero start scale = 1/PROOF_SCALE_MAX.
  gsap.set(heroText, { autoAlpha: 1, y: 0 });
  gsap.set(ctx.reticleWrapper, {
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
  gsap.set(solutionWords, { autoAlpha: 0, yPercent: 115 });
  gsap.set(solutionEyebrowWords, { autoAlpha: 0, yPercent: 115 });
  gsap.set(solutionCards, { autoAlpha: 0, y: 40 });

  // Inline start states now replace the pre-build CSS hiding.
  ctx.stage.classList.remove("is-prestaged");

  // ============================================================
  // PIN 1 timeline: Hero -> Proof. Duration exactly 1, so
  // positions below are progress values.
  // 0.00-0.12 HOLD A, 0.12-0.30 hero out, 0.30-0.70 reticle
  // move + proof in, 0.72-1.00 HOLD B.
  // ============================================================
  tl1Ref.current = gsap.timeline({ paused: true });
  tl1Ref.current.addLabel("hero", 0);
  tl1Ref.current.addLabel("toProof", 0.3);
  tl1Ref.current.addLabel("proof", 0.72);

  tl1Ref.current.fromTo(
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
  tl1Ref.current.fromTo(
    ctx.reticleWrapper,
    {
      x: () =>
        cornerPoint("top-right", metrics.headerHeight).x -
        metrics.startCx -
        100,
      y: metrics.headerHeight,
      scale: heroStartScale,
      opacity: reticleOpacity,
      transformOrigin: "center center",
      immediateRender: true,
    },
    {
      x: () =>
        cornerPoint(PROOF_CORNER, metrics.headerHeight).x - metrics.startCx,
      y: metrics.headerHeight,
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
  tl1Ref.current.fromTo(
    proofEyebrowWords,
    { autoAlpha: 0, yPercent: 115, immediateRender: true },
    {
      autoAlpha: 1,
      yPercent: 0,
      duration: 0.2,
      stagger: 0.02,
      ease: "none",
    },
    0.4,
  );

  tl1Ref.current.fromTo(
    proofWords,
    { autoAlpha: 0, yPercent: 115, immediateRender: true },
    {
      autoAlpha: 1,
      yPercent: 0,
      duration: 0.25,
      stagger: 0.015,
      ease: "none",
    },
    0.44,
  );

  tl1Ref.current.fromTo(
    proofCards,
    { autoAlpha: 0, y: 40, immediateRender: true },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.3,
      stagger: 0.025,
      ease: "none",
    },
    0.54,
  );

  // Proof heading/eyebrow containers become visible when words animate
  tl1Ref.current.set(proofEyebrow, { autoAlpha: 1 }, 0.4);
  tl1Ref.current.set(proofHeading, { autoAlpha: 1 }, 0.44);

  // ============================================================
  // PIN 2 timeline: Proof -> Problem (under stage pin).
  // 0-0.72: hand-off (proof out, problem in), 0.72-1: intro hold,
  // 1+: carousel (ticker owns cards).
  // ============================================================
  tl2Ref.current = gsap.timeline({ paused: true });

  // Proof exit (swipe up and out)
  tl2Ref.current.fromTo(
    proofEyebrowWords,
    { autoAlpha: 1, yPercent: 0, immediateRender: false },
    { autoAlpha: 0, yPercent: -115, duration: 0.5, ease: "none" },
    0,
  );
  tl2Ref.current.fromTo(
    proofWords,
    { autoAlpha: 1, yPercent: 0, immediateRender: false },
    {
      autoAlpha: 0,
      yPercent: -115,
      duration: 0.5,
      stagger: 0.015,
      ease: "none",
    },
    0,
  );
  tl2Ref.current.fromTo(
    proofCards,
    { autoAlpha: 1, y: 0, immediateRender: false },
    { autoAlpha: 0, y: -40, duration: 0.5, stagger: 0.015, ease: "none" },
    0,
  );
  tl2Ref.current.set(proofEyebrow, { autoAlpha: 0 }, 0.5);
  tl2Ref.current.set(proofHeading, { autoAlpha: 0 }, 0.5);

  // Problem enter (swipe up into view)
  tl2Ref.current.fromTo(
    problemEyebrowWords,
    { autoAlpha: 0, yPercent: 115, immediateRender: true },
    { autoAlpha: 1, yPercent: 0, duration: 0.4, stagger: 0.03, ease: "none" },
    0.5,
  );
  tl2Ref.current.fromTo(
    problemWords,
    { autoAlpha: 0, yPercent: 115, immediateRender: true },
    { autoAlpha: 1, yPercent: 0, duration: 0.45, stagger: 0.02, ease: "none" },
    0.55,
  );
  tl2Ref.current.fromTo(
    problemCards,
    { autoAlpha: 0, y: 40, immediateRender: true },
    { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.035, ease: "none" },
    0.65,
  );
  tl2Ref.current.set(problemEyebrow, { autoAlpha: 1 }, 0.5);

  // Problem lead lines: start at 50% of the hand-off travel
  // (tl2 0.36 of the 0-0.72 hand-off), complete by its end.
  // Handled by seekProblemLead in governing render.

  // Solution section start states (hidden until Problem -> Solution hand-off)
  tl2Ref.current.set(solutionEyebrow, { opacity: 0 });
  tl2Ref.current.set(solutionHeading, { autoAlpha: 0, yPercent: 115 });
  tl2Ref.current.set(solutionEyebrowWords, { autoAlpha: 0, yPercent: 115 });
  tl2Ref.current.set(solutionCards, { autoAlpha: 0, y: 40 });

  // Reticle travel from proof corner to problem corner (top-right under header)
  // This is now handled by the reticle glue ticker, not tl2 directly.
  // But we keep the end state here for the hold.

  // Hold labels for pin 1
  tl2Ref.current.addLabel("handoff", 0);
  tl2Ref.current.addLabel("problem", 0.72);

  // Assign back to timelines object
  timelines.tl1 = tl1Ref.current;
  timelines.tl2 = tl2Ref.current;
};
