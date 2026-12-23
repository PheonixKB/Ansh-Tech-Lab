import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

export interface StageMetrics {
  headerHeight: number;
  reticleSize: number;
  startCx: number;
  startCy: number;
  ringRadiusPx: number;
  proofScale: number;
  problemScale: number;
}

export interface HoldStage {
  el: HTMLElement;
  toneAlt: boolean;
  fits: boolean;
  pin: ScrollTrigger | null;
  tl: gsap.core.Timeline | null;
  pinEnd?: string | (() => string);
}

export interface ScrollStage {
  el: HTMLElement;
  toneAlt: boolean;
  fits: boolean;
  pin: ScrollTrigger | null;
  tl: gsap.core.Timeline | null;
}

export interface LineReveal {
  anim: gsap.core.Timeline | null;
}

export interface ProofCardReveal {
  title: LineReveal;
  body: LineReveal;
}

export interface ProblemCardReveal {
  title: HTMLElement | null;
  body: LineReveal;
}

export interface SolutionCardReveal {
  title: HTMLElement | null;
  body: LineReveal;
}

export interface StageElements {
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
  solutionHeading: HTMLElement;
  solutionLead: HTMLElement;
  solutionCards: HTMLElement[];
  solutionViewport: HTMLElement;
  solutionStack: HTMLElement;
}

export interface LayoutConstants {
  PROOF_SCALE_MAX: number;
  PROBLEM_SCALE_VISUAL: number;
  HERO_RETICLE_SIZE: number;
  PROOF_RETICLE_SIZE: number;
  RING_OUTER_UNITS: number;
  SIZE_REF_PX: number;
  RING_CLEARANCE_PX: number;
  CHALLENGE_REST_GAP_PX: number;
}

export interface PaceValues {
  step: number;
  intro: number;
  leadIn: number;
  leadOut: number;
}

export interface StageRuntime {
  // shared mutable state
  active: boolean;
  builtCleanup: (() => void) | undefined;
  smoother: any | null;
  metrics: StageMetrics;
  tl1: gsap.core.Timeline | null;
  tl2: gsap.core.Timeline | null;
  st1: ScrollTrigger | null;
  allStages: ScrollStage[] | null;
  holdStages: HoldStage[];
  pinnedByEl: Map<HTMLElement, HoldStage>;
  holdSplits: SplitText[];
  lineSplits: SplitText[];
  extraCleanups: (() => void)[];
  // css constants
  layout: LayoutConstants;
  pace: PaceValues;
  solutionHoldFrac: number;
  // reticle opacity
  reticleOpacity: number;
  // splits
  proofSplit: SplitText;
  problemSplit: SplitText;
  proofEyebrowSplit: SplitText;
  problemEyebrowSplit: SplitText;
  problemLeadReveal: LineReveal;
  proofCardReveals: ProofCardReveal[];
  problemCardReveals: ProblemCardReveal[];
  solutionCardReveals: SolutionCardReveal[];
  // layout numbers
  challengePitch: number;
  challengeVisibleCount: number;
  challengeCardWidth: number;
  challengeCardHeight: number;
  challengeCardsLeft: number;
  challengeRc: number;
  challengeTopY0: number;
  challengeRestTops: number[];
  solutionPitch: number;
  solutionVisibleCount: number;
  solutionCardWidth: number;
  solutionCardHeight: number;
  solutionCardsLeft: number;
  solutionRc: number;
  solutionTopY0: number;
  solutionRestTops: number[];
  // fade
  fadeBoundaries: { start: number; end: number; toneAlt: boolean }[] | null;
  solutionDocTop: number;
  solutionHeight: number;
  // dom created in build
  main: HTMLElement | null;
  smoothWrapper: HTMLElement | null;
  smoothContent: HTMLElement | null;
  fixedLayer: HTMLElement | null;
  bgLayer: HTMLElement | null;
  altToneEl: HTMLElement | null;
  // elements
  elements: StageElements;
  // context
  context: any | null;
}
