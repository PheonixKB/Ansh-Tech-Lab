// ============================================================
// Proof Background Ticker — Drives proof bg opacity via scroll
// ============================================================

import { gsap } from "gsap";
import type { StageMetrics, FadeCache } from "../types";
import { clamp01 } from "../utils";

export interface TickerController {
  start: () => void;
  stop: () => void;
}

export const createProofBackgroundTicker = (
  proofBackground: HTMLElement,
  metrics: StageMetrics,
  fadeCache: FadeCache,
  st1: any, // ScrollTrigger
  getFadeBoundaries: () => { start: number; end: number; toneAlt: boolean }[] | null
): TickerController => {
  let tickerActive = false;

  const tick = () => {
    if (!tickerActive) return;
    if (!st1 || !st1.isActive) return;

    const boundaries = getFadeBoundaries();
    if (!boundaries) return;

    // Find the proof->problem boundary (index 1)
    const boundary = boundaries[1];
    if (!boundary) return;

    const progress = clamp01(
      (window.scrollY - boundary.start) / (boundary.end - boundary.start)
    );
    proofBackground.style.opacity = String(progress);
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