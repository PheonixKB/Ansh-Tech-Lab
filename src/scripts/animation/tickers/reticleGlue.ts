// ============================================================
// Reticle Glue Ticker — Keeps reticle synced during hand-off
// ============================================================

import { gsap } from "gsap";
import type { StageMetrics, FadeCache } from "../types";
import { cornerPoint, clamp01 } from "../utils";
import { BASE_PIN_VH, HANDOFF_VH, PROOF_CORNER } from "../constants";

interface ReticleGlueState {
  reticleWrapper: HTMLElement;
  metrics: StageMetrics;
  st1: any; // ScrollTrigger
  fadeCache: FadeCache;
}

export interface TickerController {
  start: () => void;
  stop: () => void;
}

export const createReticleGlueTicker = (
  state: ReticleGlueState
): TickerController => {
  const { reticleWrapper, metrics, st1, fadeCache } = state;
  let tickerActive = false;

  const tick = () => {
    if (!tickerActive) return;
    if (!st1 || !st1.isActive) return;

    const y = window.scrollY;
    const lm = {
      vh: window.innerHeight,
      handoffStart: st1.start + BASE_PIN_VH * window.innerHeight,
      handoffEnd: st1.start + BASE_PIN_VH * window.innerHeight + HANDOFF_VH * window.innerHeight,
    };

    // Only glue during hand-off (proof -> problem)
    if (y < lm.handoffStart || y > lm.handoffEnd) return;

    const progress = clamp01((y - lm.handoffStart) / (lm.handoffEnd - lm.handoffStart));

    // Interpolate reticle position from proof corner to problem corner (top-right under header)
    const proofCorner = cornerPoint(PROOF_CORNER, metrics.headerHeight);
    const problemCorner = cornerPoint("top-right", metrics.headerHeight);

    const startX = proofCorner.x - metrics.startCx;
    const startY = proofCorner.y - metrics.startCy;
    const endX = problemCorner.x - metrics.startCx;
    const endY = problemCorner.y - metrics.startCy;

    const x = startX + (endX - startX) * progress;
    const yPos = startY + (endY - startY) * progress;

    // Scale interpolates from proof scale to problem scale
    const scale = metrics.proofScale + (metrics.problemScale - metrics.proofScale) * progress;

    gsap.set(reticleWrapper, {
      x,
      y: yPos,
      scale,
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