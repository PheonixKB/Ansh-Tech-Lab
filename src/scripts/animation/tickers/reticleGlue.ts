// ============================================================
// Reticle Glue Ticker — Complete reticle path through all sections
// Per design.md section 3.5:
// Hero (right of center) → Proof (bottom-right) → Problem (top-right)
// → Solution (top-left) → How it works (bottom-right) → Partners (fade out at bottom-right)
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
    const howPin = holdStages[1]?.pin;
    const partnersPin = holdStages[2]?.pin;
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

    // How it works section landmarks
    const howDocTop = howPin
      ? howPin.start + (howPin.start - headerBottom)
      : (() => {
          const el = holdStages[1]?.el;
          return el ? el.getBoundingClientRect().top + window.scrollY - headerBottom : solutionHoldEnd + vh;
        })();
    const howHoldStart = howPin
      ? howPin.start + 0.72 * (howPin.end - howPin.start)
      : howDocTop;
    const howHoldEnd = howPin
      ? howPin.end
      : Math.max(howDocTop, howDocTop + vh);

    // Partners section landmarks
    const partnersDocTop = partnersPin
      ? partnersPin.start + (partnersPin.start - headerBottom)
      : (() => {
          const el = holdStages[2]?.el;
          return el ? el.getBoundingClientRect().top + window.scrollY - headerBottom : howHoldEnd + vh;
        })();
    const partnersHoldStart = partnersPin
      ? partnersPin.start + 0.72 * (partnersPin.end - partnersPin.start)
      : partnersDocTop;
    const partnersHoldEnd = partnersPin
      ? partnersPin.end
      : Math.max(partnersDocTop, partnersDocTop + vh);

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
    } else if (scrollY < howHoldStart) {
      // Solution -> How it works transition:
      // Reticle travels down left edge from top-left to bottom-left,
      // then along bottom edge from bottom-left to bottom-right.
      // Two legs sized by distance: down leg (vh) and bottom leg (vw)
      // share the travel in proportion, with no easing between them.
      const downLeg = vh;
      const bottomLeg = viewportW;
      const totalTravel = downLeg + bottomLeg;
      const progress = clamp01((scrollY - solutionHoldEnd) / (FADE_SHARE * totalTravel));

      if (progress <= downLeg / totalTravel) {
        // Down the left edge
        const p = progress / (downLeg / totalTravel);
        centreX = 0;
        centreY = gsap.utils.interpolate(headerBottom, vh, p);
      } else {
        // Along the bottom edge to bottom-right
        const p = (progress - downLeg / totalTravel) / (bottomLeg / totalTravel);
        centreX = gsap.utils.interpolate(0, viewportW, p);
        centreY = vh;
      }
    } else if (scrollY < howHoldEnd) {
      // How it works hold: reticle fixed at bottom-right corner
      centreX = viewportW;
      centreY = vh;
    } else if (scrollY < partnersHoldStart) {
      // How it works -> Partners transition: reticle stays at
      // bottom-right and fades out
      const travel = Math.max(1, partnersHoldStart - howHoldEnd);
      const p = FADE_EASE(
        clamp01((scrollY - howHoldEnd) / (FADE_SHARE * travel))
      );
      centreX = viewportW;
      centreY = vh;
      opacity = gsap.utils.interpolate(reticleOpacity * 0.5, 0, p);
      if (p >= 1) hidden = true;
    } else if (scrollY < partnersHoldEnd) {
      // Partners hold: reticle stays at bottom-right, fully faded
      centreX = viewportW;
      centreY = vh;
      opacity = 0;
      hidden = true;
    } else {
      // After Partners: reticle gone
      hidden = true;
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