// ============================================================
// Governing Timeline Renderer — Orchestrates all timelines
// ============================================================

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type {
  TimelineRefs,
  ScrollStage,
  HoldStage,
  FadeCache,
  RenderCache,
  ReticleTargetRefs,
  RevealCollections,
} from "../types";
import {
  renderTimelineAt,
  targetsInclude,
  clamp01,
} from "../utils";
import {
  BASE_PIN_VH,
  HANDOFF_VH,
  INTRO_VH,
  SOLUTION_BG_TRANSITION_END_FRAC,
} from "../constants";

// Stage-pin scroll landmarks (native scroll coords).
// The pin runs BASE_PIN_VH (hero -> proof), where the hand-off starts,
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
const handoffProgressAt = (start: number, y: number): number => {
  const lm = stageLandmarks(start);
  if (y < lm.handoffStart) return 0;
  if (y < lm.handoffEnd) {
    return ((y - lm.handoffStart) / (HANDOFF_VH * lm.vh)) * 0.72;
  }
  return 0.72 + clamp01((y - lm.handoffEnd) / (INTRO_VH * lm.vh)) * 0.28;
};

// Scroll position where the section's top reaches the bottom
// of the header (its pin start, had it been pinned).
const topAtHeader = (el: HTMLElement, headerHeight: number): number =>
  el.getBoundingClientRect().top + window.scrollY - headerHeight;

const zoneEndOf = (stage: ScrollStage): number =>
  stage.pin ? stage.pin.end : topAtHeader(stage.el, 0); // headerHeight passed separately

const entryEndOf = (stage: ScrollStage): number =>
  stage.pin ? stage.pin.start : topAtHeader(stage.el, 0);

const holdStartOf = (stage: ScrollStage): number => {
  if (!stage.pin) return topAtHeader(stage.el, 0);
  return stage.pin.start + 0.72 * (stage.pin.end - stage.pin.start);
};

// Problem -> Solution background transition ends at a fraction
// of the solution pin distance (faster than waiting for hold start).
const solutionBgTransitionEnd = (
  allStages: ScrollStage[],
  st1: ScrollTrigger | null
): number => {
  if (!allStages || !st1) return 0;
  const s = allStages[0];
  if (!s.pin) return topAtHeader(s.el, 0);
  return s.pin.start + SOLUTION_BG_TRANSITION_END_FRAC * (s.pin.end - s.pin.start);
};

// Seek proof card text lines
export const seekProofCardLines = (
  p: number,
  proofCardReveals: RevealCollections["proofCardReveals"]
): void => {
  proofCardReveals.forEach((reveal, i) => {
    const local = clamp01((p - (0.56 + i * 0.03)) / 0.11);
    reveal.title.anim?.progress(local);
    reveal.body.anim?.progress(clamp01((local - 0.3) / 0.7));
  });
};

// Seek problem lead lines
export const seekProblemLead = (
  tl2p: number,
  problemLeadReveal: RevealCollections["problemLeadReveal"]
): void => {
  problemLeadReveal.anim?.progress(clamp01((tl2p - 0.36) / 0.22));
};

// Hide problem intro elements
export const hideProblemIntro = (
  problemEyebrow: HTMLElement,
  problemCards: HTMLElement[],
  problemWords: HTMLElement[],
  problemEyebrowWords: HTMLElement[]
): void => {
  gsap.set(problemEyebrow, { autoAlpha: 0 });
  gsap.set(problemCards, { autoAlpha: 0, y: 40 });
  problemWords.forEach((word) =>
    gsap.set(word, { autoAlpha: 0, yPercent: 115 })
  );
  problemEyebrowWords.forEach((word) =>
    gsap.set(word, { autoAlpha: 0, yPercent: 115 })
  );
};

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
  headerHeight: number
): number => {
  const entryEnd = entryEndOf(stage);
  if (stage.pin) {
    if (y < stage.pin.start) {
      return (
        clamp01((y - entryStart) / Math.max(1, entryEnd - entryStart)) * 0.5
      );
    }
    const pinDist = Math.max(1, stage.pin.end - stage.pin.start);
    const holdStart = stage.pin.start + 0.72 * pinDist;
    if (y < holdStart) {
      return 0.5 + clamp01((y - stage.pin.start) / (0.72 * pinDist)) * 0.22;
    }
    return (
      0.72 +
      clamp01((y - holdStart) / Math.max(1, pinDist - 0.72 * pinDist)) * 0.28
    );
  }
  const entryP = clamp01(
    (y - entryStart) / Math.max(1, entryEnd - entryStart)
  );
  const afterP = clamp01((y - entryEnd) / window.innerHeight);
  return entryP * 0.72 + afterP * 0.28;
};

// Main governing render function
export const applyGoverning = (
  timelines: TimelineRefs,
  fadeCache: FadeCache,
  headerHeight: number,
  problemEyebrow: HTMLElement,
  proofCardReveals: RevealCollections["proofCardReveals"],
  problemLeadReveal: RevealCollections["problemLeadReveal"],
  problemWords: HTMLElement[],
  problemEyebrowWords: HTMLElement[],
  reticleTargetRefs: ReticleTargetRefs
): void => {
  const { tl1, tl2, st1, allStages, holdStages } = timelines;
  if (!tl1 || !tl2 || !st1 || !allStages) return;

  const seq = allStages;
  const y = window.scrollY;
  const lm = stageLandmarks(st1.start);

  if (y < st1.start) {
    const p = st1.progress;
    renderTimelineAt(tl1, p);
    seekProofCardLines(p, proofCardReveals);
    seekProblemLead(0, problemLeadReveal);
    hideProblemIntro(problemEyebrow, [], problemWords, problemEyebrowWords);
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
      seekProofCardLines(p, proofCardReveals);
      seekProblemLead(0, problemLeadReveal);
      hideProblemIntro(problemEyebrow, [], problemWords, problemEyebrowWords);
    } else {
      renderTimelineAt(
        tl1,
        1,
        (child) => targetsInclude(child, reticleTargetRefs),
        "reticle"
      );
      const tl2p = handoffProgressAt(st1.start, y);
      renderTimelineAt(tl2, tl2p);
      seekProofCardLines(1, proofCardReveals);
      seekProblemLead(tl2p, problemLeadReveal);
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
    "reticle"
  );
  renderTimelineAt(tl2, 1);
  seekProofCardLines(1, proofCardReveals);
  seekProblemLead(1, problemLeadReveal);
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
      holdProgress(activeStage, activeEntryStart, y, headerHeight)
    );
  }

  for (let i = active + 1; i < seq.length; i++) {
    const stage = seq[i];
    if (stage.tl) renderTimelineAt(stage.tl, 0);
  }
};

// Sync timelines after refresh
export const syncTimelines = (timelines: TimelineRefs): void => {
  const { tl1, tl2, st1, holdStages } = timelines;
  if (!tl1 || !st1) return;

  // Clear render cache
  // Note: renderCache is managed externally, this just invalidates timelines
  tl1.invalidate();
  tl2?.invalidate();
  holdStages.forEach((stage) => stage.tl?.invalidate());
};

// Rebuild fade cache after refresh
export const rebuildFadeCache = (
  fadeCache: FadeCache,
  allStages: ScrollStage[],
  st1: ScrollTrigger | null,
  solutionSection: HTMLElement
): void => {
  if (!st1 || !allStages) return;

  fadeCache.solutionDocTop = solutionSection.parentElement?.classList.contains("pin-spacer")
    ? solutionSection.parentElement.offsetTop
    : solutionSection.offsetTop;
  fadeCache.solutionHeight = solutionSection.offsetHeight;

  const lm = stageLandmarks(st1.start);
  const baseDist = Math.max(1, lm.handoffStart - st1.start);

  const boundaries: { start: number; end: number; toneAlt: boolean }[] = [
    {
      start: st1.start + 0.3 * baseDist,
      end: st1.start + 0.72 * baseDist,
      toneAlt: true,
    },
    // Proof -> Problem: grey fades to the page tone over the
    // whole hand-off, with the reference fade share/ease.
    { start: lm.handoffStart, end: lm.handoffEnd, toneAlt: false },
    // Problem -> Solution: from stage pin end to solution BG transition end.
    {
      start: st1.end,
      end: solutionBgTransitionEnd(allStages, st1),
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

  fadeCache.fadeBoundaries = boundaries;
};