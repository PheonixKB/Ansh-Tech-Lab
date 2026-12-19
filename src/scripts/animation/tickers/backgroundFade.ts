// ============================================================
// Background Fade Ticker — Crossfades section backgrounds
// Matches original syncSectionBackgrounds: accumulates opacity
// across all fade boundaries using reference fade share/ease
// ============================================================

import { gsap } from "gsap";
import type { FadeCache, FadeBoundary } from "../types";
import { clamp01 } from "../utils";
import { FADE_SHARE, FADE_EASE } from "../constants";

interface BackgroundFadeState {
  altToneEl: HTMLElement;
  fadeCache: FadeCache;
}

export interface TickerController {
  start: () => void;
  stop: () => void;
}

export const createBackgroundFadeTicker = (
  state: BackgroundFadeState
): TickerController => {
  const { altToneEl, fadeCache } = state;
  let tickerActive = false;

  const tick = () => {
    if (!tickerActive) return;
    if (!fadeCache.fadeBoundaries) return;

    const y = window.scrollY;
    let alt = 0; // hero tone: page (0 = page tone, 1 = alt tone)

    for (const boundary of fadeCache.fadeBoundaries) {
      const travel = Math.max(1, boundary.end - boundary.start);
      const p = FADE_EASE(
        clamp01((y - boundary.start) / (FADE_SHARE * travel))
      );
      // Accumulate: add or subtract based on toneAlt
      alt += (boundary.toneAlt ? 1 : 0 - alt) * p;
    }

    // Clamp to valid range
    alt = Math.max(0, Math.min(1, alt));
    altToneEl.style.opacity = String(alt);
    // The page tone is always visible underneath, alt tone crossfades on top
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