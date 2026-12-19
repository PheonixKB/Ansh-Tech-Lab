// ============================================================
// Reticle Glue Ticker — Complete reticle path through all sections
// Original behavior: bottom-right (proof) → top-right (problem)
// → top-left (solution) → leaves page
// ============================================================

import { gsap } from "gsap";
import type { StageMetrics, FadeCache, HoldStage } from "../types";
import { cornerPoint, clamp01 } from "../utils";
import {
  BASE_PIN_VH,
  HANDOFF_VH,
  PROOF_CORNER,
  SOLUTION_BG_TRANSITION_END_FRAC,
  FADE_SHARE,
  FADE_EASE,
} from "../constants";

interface ReticleGlueState {
  reticleWrapper: HTMLElement;
  metrics: StageMetrics;
  st1: any; // ScrollTrigger
  fadeCache: FadeCache;
  solutionSection: HTMLElement;
  holdStages: HoldStage[];
  smoother: any; // ScrollSmoother
  reticleOpacity: number;
}

export interface TickerController {
  start: () => void;
  stop: () => void;
}

export const createReticleGlueTicker = (
  state: ReticleGlueState
): TickerController => {
  const {
    reticleWrapper,
    metrics,
    st1,
    fadeCache,
    solutionSection,
    holdStages,
    smoother,
    reticleOpacity,
  } = state;

  let tickerActive = false;
  let glueHidden = false;
  let lastGlueX: number | null = null;
  let lastGlueY: number | null = null;
  let lastGlueScale: number | null = null;
  let lastGlueOpacity: number | null = null;

  const tick = () => {
    if (!tickerActive) return;
    if (!st1 || !solutionSection) return;

    // Use smoothed scroll for position so the centre stays glued
    // to the rendered hand-off while ScrollSmoother catches up.
    const scrollY = smoother ? smoother.scrollTop() : window.scrollY;
    const vh = window.innerHeight;
    const viewportW = document.documentElement.clientWidth || window.innerWidth;

    // Stage landmarks
    const lm = {
      vh,
      handoffStart: st1.start + BASE_PIN_VH * vh,
      handoffEnd: st1.start + BASE_PIN_VH * vh + HANDOFF_VH * vh,
    };

    const solutionPin = holdStages[0]?.pin;
    const solutionDocTop = fadeCache.solutionDocTop;
    const solutionHeight = fadeCache.solutionHeight;
    const headerBottom = metrics.headerHeight;

    const solutionAtHeader = solutionPin
      ? solutionPin.start
      : solutionDocTop - headerBottom;
    const solutionHoldStart = solutionPin
      ? solutionPin.start + 0.72 * (solutionPin.end - solutionPin.start)
      : solutionAtHeader;
    const solutionHoldEnd = solutionPin
      ? solutionPin.end
      : Math.max(solutionAtHeader, solutionDocTop + solutionHeight - vh);

    let centreX = viewportW;
    let centreY: number;
    let scale = metrics.problemScale;
    let opacity = reticleOpacity * 0.5;
    let hidden = false;

    if (scrollY < lm.handoffStart) {
      // Before hand-off: tl1 owns the reticle
      if (glueHidden) {
        glueHidden = false;
        reticleWrapper.classList.remove("is-hidden");
        gsap.set(reticleWrapper, { visibility: "visible" });
      }
      return;
    }

    if (scrollY < lm.handoffEnd) {
      // Proof -> Problem hand-off: reticle travels up right edge
      // from proof corner (bottom-right) to top-right under header
      const p = clamp01(
        (scrollY - lm.handoffStart) / Math.max(1, HANDOFF_VH * vh)
      );
      const proofCorner = cornerPoint(PROOF_CORNER, headerBottom);
      centreY = gsap.utils.interpolate(proofCorner.y, headerBottom, p);
      scale = gsap.utils.interpolate(
        metrics.proofScale,
        metrics.problemScale,
        p
      );
      opacity = gsap.utils.interpolate(
        reticleOpacity * 0.55,
        reticleOpacity * 0.5,
        p
      );
    } else if (scrollY < st1.end) {
      // Problem intro hold: reticle fixed at top-right under header
      centreY = headerBottom;
    } else if (scrollY < solutionHoldStart) {
      // Problem -> Solution transition: reticle travels along
      // top edge from right to left, scrubbed with scroll
      const travel = Math.max(1, solutionHoldStart - st1.end);
      const p = FADE_EASE(
        clamp01((scrollY - st1.end) / (FADE_SHARE * travel))
      );
      centreX = viewportW * (1 - p);
      centreY = headerBottom;
    } else if (scrollY < solutionHoldEnd) {
      // Solution hold and carousel: reticle fixed at top-left
      // corner just under the header
      centreX = 0;
      centreY = headerBottom;
    } else {
      // After Solution pin: reticle leaves with the page and
      // fades out before section 04 (How it works)
      centreX = 0;
      centreY = headerBottom - (scrollY - solutionHoldEnd);
      const fadeP = clamp01((scrollY - solutionHoldEnd) / (0.4 * vh));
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

    const nextX = centreX - metrics.startCx;
    const nextY = centreY - metrics.startCy;

    // Avoid redundant gsap.set calls
    if (
      lastGlueX !== null &&
      lastGlueY !== null &&
      lastGlueScale !== null &&
      lastGlueOpacity !== null &&
      lastGlueX === nextX &&
      lastGlueY === nextY &&
      lastGlueScale === scale &&
      lastGlueOpacity === opacity
    ) {
      return;
    }
    lastGlueX = nextX;
    lastGlueY = nextY;
    lastGlueScale = scale;
    lastGlueOpacity = opacity;

    gsap.set(reticleWrapper, {
      x: nextX,
      y: nextY,
      scale,
      opacity,
      transformOrigin: "center center",
    });
  };

  return {
    start: () => {
      tickerActive = true;
      gsap.ticker.add(tick);
    },
    stop: () => {
      tickerActive = false;
      gsap.ticker.remove(tick);
    },
  };
};