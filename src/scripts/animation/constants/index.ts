// ============================================================
// Animation Constants — Centralized configuration
// ============================================================

import type { CornerName } from "../types";

// GSAP MatchMedia queries
export const stageQuery =
  "(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
export const fallbackQuery =
  "(max-width: 767px) and (prefers-reduced-motion: no-preference), (max-height: 639px) and (prefers-reduced-motion: no-preference)";

// Easing
export const EASE = "power2.out";

// CSS Custom Property fallbacks
export const CSS_DEFAULTS = {
  "--reticle-proof-scale": 2.2,
  "--reticle-problem-scale": 2,
  "--reticle-hero-size": 620,
  "--reticle-ring-outer": 290,
  "--reticle-size-ref": 1900,
  "--reticle-clearance": 24,
  "--challenge-rest-gap": 16,
} as const;

// Derived constants (computed from CSS at runtime)
export const HERO_RETICLE_SIZE = 620; // CSS_DEFAULTS["--reticle-hero-size"]
export const PROOF_RETICLE_SIZE = HERO_RETICLE_SIZE * 2.2; // HERO_RETICLE_SIZE * CSS_DEFAULTS["--reticle-proof-scale"]
export const PROOF_CORNER: CornerName = "bottom-right";

// ============================================================
// PACE PRESETS (viewport-height multiples per card step)
// ============================================================
// See design.md section 3.4 for details.
// In development, ?pace=brisk|balanced|relaxed switches preset.
// Production ignores the query param.

export const PACE_PRESETS = {
  brisk: {
    step: 0.14,
    intro: 0.30,
    leadIn: 0.20,
    leadOut: 0.15,
  },
  balanced: {
    step: 0.22,
    intro: 0.40,
    leadIn: 0.30,
    leadOut: 0.20,
  },
  relaxed: {
    step: 0.35,
    intro: 0.60,
    leadIn: 0.45,
    leadOut: 0.30,
  },
} as const;

export type PacePreset = keyof typeof PACE_PRESETS;
export const DEFAULT_PACE: PacePreset = "balanced";

// Get current pace preset (checks URL in dev, otherwise default)
export const getPacePreset = (): typeof PACE_PRESETS[PacePreset] => {
  if (typeof window !== "undefined" && import.meta.env.DEV) {
    const params = new URLSearchParams(window.location.search);
    const pace = params.get("pace") as PacePreset | null;
    if (pace && pace in PACE_PRESETS) return PACE_PRESETS[pace];
  }
  return PACE_PRESETS[DEFAULT_PACE];
};

// Current pace values (reactive to preset change via getPacePreset)
export const getChallengeStepVH = () => getPacePreset().step;
export const getChallengeIntroVH = () => getPacePreset().intro;
export const getSolutionLeadInVH = () => getPacePreset().leadIn;
export const getSolutionLeadOutVH = () => getPacePreset().leadOut;

// ============================================================
// SCROLL SPEED CONSTANTS (legacy - use getPacePreset() instead)
// ============================================================
// Challenge carousel: each card step scrolls this many viewport
// heights. LOWER = FASTER (less scroll per card).
export const CHALLENGE_STEP_VH = 4;

// Challenge: dead-tail hold after the last card leaves (vh).
// Pin releases shortly after the last card exits so the next
// section arrives right away. Tunable.
export const CHALLENGE_TAIL_VH = 30;

// Solution carousel: scroll distance per card step (vh).
// LOWER = FASTER. Previous: 12vh per card. Substantially faster: 4vh per card.
export const SOLUTION_STEP_VH = 4;

// Solution: lead-in hold before the carousel starts (vh).
// LOWER = faster Problem→Solution transition (reticle top-edge travel).
// Previous: 5vh. Faster: 1vh.
export const SOLUTION_LEAD_IN_VH = 5;

// Solution: lead-out hold after the last card leaves (vh).
// Reduced to shorten solution pin distance, which speeds up
// the Problem->Solution background transition (ends at 72% of pin).
export const SOLUTION_LEAD_OUT_VH = 4;

// Background transition end fraction: how far into the solution
// pin the Problem->Solution background crossfade completes.
// 0.72 = original (at hold start). Lower = faster transition.
// 0.35 = transition completes at 35% of solution pin distance.
export const SOLUTION_BG_TRANSITION_END_FRAC = 0.72;

// Solution text reveal delay: timeline progress at which text starts revealing.
// Background transition halfway is at ~0.54 holdProgress.
// Set to 0.55 so text starts after background is halfway.
export const SOLUTION_TEXT_REVEAL_DELAY = 0.55;

// One pinned stage (pin 1) carries hero -> proof -> Problem.
// Its scroll length, in viewport heights: the original 4.5vh
// hero/proof travel (BASE_PIN_VH) plus the in-place proof ->
// Problem hand-off (HANDOFF_VH, starting 4.5vh into the pin),
// plus a 1vh Problem intro hold (INTRO_VH, the original
// SECTION_HOLD_END length), plus one carousel step per card.
export const HANDOFF_VH = 1;
export const INTRO_VH = 1;
export const BASE_PIN_VH = 4.5;

// Pinned-hold length for sections that fit (How it works,
// Partners, FAQ, CTA): their scrubbed reveals run over half a
// screen of scroll instead of a full one.
export const SECTION_HOLD_END = "+=50%";

// Reference fade (hero -> proof), measured from the original
// proof-background tween: opacity is a linear ramp over pin-1
// progress 0.30-0.65, while the travel (proof-in) spans
// 0.30-0.72. FADE_SHARE is that ramp as a share of one boundary's
// travel; FADE_EASE is the identity (the reference uses a plain
// linear clamp). Reused for every section boundary.
export const FADE_SHARE = 0.35 / 0.42;
export const FADE_EASE = (t: number) => t;

// Layout constants
export const MIN_CARDS_WIDTH = 320;
export const RING_OUTER_UNITS = 290;
export const SIZE_REF_PX = 1900;
export const RING_CLEARANCE_PX = 24;
export const CHALLENGE_REST_GAP_PX = 16;
export const PROOF_SCALE_MAX = 2.2;
export const PROBLEM_SCALE_VISUAL = 2;

// Reticle position constants for each section
export const RETICLE_POSITIONS = {
  hero: { x: "right-of-center", y: "center", scale: 0.45, opacity: 1 },
  proof: { corner: "bottom-right", scale: 2.2, opacity: 0.55 },
  problem: { corner: "top-right", scale: 2.0, opacity: 0.5 },
  solution: { corner: "top-left", scale: 2.0, opacity: 0.5 },
  howItWorks: { corner: "bottom-right", scale: 2.0, opacity: 0.5 },
  partners: { corner: "bottom-right", scale: 2.0, opacity: 0.5, fadeOut: true },
} as const;