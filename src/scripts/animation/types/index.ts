// ============================================================
// Animation Types — TypeScript interfaces and types
// ============================================================

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

// Stage corner names
export type CornerName = "bottom-right" | "bottom-left" | "top-right" | "top-left";

// Metrics measured from layout (pure, no scroll/transform dependencies)
export interface StageMetrics {
  headerHeight: number;
  reticleSize: number;
  startCx: number;
  startCy: number;
  ringRadiusPx: number;
  proofScale: number;
  problemScale: number;
}

// Hold stage configuration for sections after Problem
export interface HoldStage {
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

// Scroll stage (used for governing timeline progress)
export interface ScrollStage {
  el: HTMLElement;
  toneAlt: boolean;
  fits: boolean;
  pin: ScrollTrigger | null;
  tl: gsap.core.Timeline | null;
}

// Fade boundary for background crossfades
export interface FadeBoundary {
  start: number;
  end: number;
  toneAlt: boolean;
}

// Line reveal animation (for masked line reveals)
export interface LineReveal {
  anim: gsap.core.Timeline | null;
}

// Proof card reveals (title + body)
export interface ProofCardReveal {
  title: LineReveal;
  body: LineReveal;
}

// Problem card reveals (title is a flex link, body is masked lines)
export interface ProblemCardReveal {
  title: HTMLElement | null;
  body: LineReveal;
}

// Solution card reveals (mirrored from Problem)
export interface SolutionCardReveal {
  title: HTMLElement | null;
  body: LineReveal;
}

// Card layout measurements (shared between challenge and solution)
export interface CardLayout {
  pitch: number;
  visibleCount: number;
  cardWidth: number;
  cardHeight: number;
  cardsLeft: number;
  rc: number;
  topY0: number;
  restTops: number[];
}

// Reticle target refs for render skipping
export interface ReticleTargetRefs extends Set<HTMLElement> {}

// Cleanup function type
export type CleanupFn = () => void;

// Extra cleanups array
export type ExtraCleanups = CleanupFn[];

// Scroll position landmarks
export interface StageLandmarks {
  vh: number;
  handoffStart: number;
  handoffEnd: number;
  introEnd: number;
}

// Animation context for matchMedia
export interface AnimationContext {
  stage: HTMLElement;
  hero: HTMLElement;
  proof: HTMLElement;
  problem: HTMLElement;
  solutionSection: HTMLElement;
  howSection: HTMLElement;
  partnersSection: HTMLElement;
  faqSection: HTMLElement;
  ctaSection: HTMLElement;
  reticleWrapper: HTMLElement;
  reticle: HTMLElement;
  header: HTMLElement;
}

// Element references for the main animation
export interface ElementRefs {
  heroText: HTMLElement[];
  proofEyebrow: HTMLElement;
  proofHeading: HTMLElement;
  proofCards: HTMLElement[];
  proofBackground: HTMLElement;
  problemEyebrow: HTMLElement;
  problemHeading: HTMLElement;
  problemLead: HTMLElement;
  problemCards: HTMLElement[];
  problemViewport: HTMLElement;
  problemStack: HTMLElement;
  solutionEyebrow: HTMLElement;
  solutionEyebrowWords: HTMLElement[];
  solutionHeading: HTMLElement;
  solutionLead: HTMLElement;
  solutionCards: HTMLElement[];
  solutionViewport: HTMLElement;
  solutionStack: HTMLElement;
}

// SplitText collections for cleanup
export interface SplitCollections {
  proofSplit: SplitText;
  proofEyebrowSplit: SplitText;
  problemSplit: SplitText;
  problemEyebrowSplit: SplitText;
  solutionSplit: SplitText;
  solutionEyebrowSplit: SplitText;
  lineSplits: SplitText[];
  holdSplits: SplitText[];
}

// Reveal collections
export interface RevealCollections {
  proofWords: HTMLElement[];
  proofEyebrowWords: HTMLElement[];
  problemWords: HTMLElement[];
  problemEyebrowWords: HTMLElement[];
  solutionWords: HTMLElement[];
  solutionEyebrowWords: HTMLElement[];
  proofCardReveals: ProofCardReveal[];
  problemCardReveals: ProblemCardReveal[];
  solutionCardReveals: SolutionCardReveal[];
  problemLeadReveal: LineReveal;
  solutionLeadReveal: LineReveal;
  solutionEyebrow: HTMLElement;
  solutionCards: HTMLElement[];
  noLineReveal: LineReveal;
}

// Timeline references
export interface TimelineRefs {
  tl1: gsap.core.Timeline | null;
  tl2: gsap.core.Timeline | null;
  st1: ScrollTrigger | null;
  allStages: ScrollStage[] | null;
  holdStages: HoldStage[];
  pinnedByEl: Map<HTMLElement, HoldStage>;
}

// Render cache
export type RenderCache = WeakMap<
  object,
  { progress: number; tag: string }
>;

// Fade cache
export interface FadeCache {
  fadeBoundaries: FadeBoundary[] | null;
  solutionDocTop: number;
  solutionHeight: number;
}