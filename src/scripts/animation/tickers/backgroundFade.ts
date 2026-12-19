// ============================================================
// Background Fade Ticker — Crossfades section backgrounds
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
    let opacity = 0;
    let currentToneAlt = false;

    for (const boundary of fadeCache.fadeBoundaries) {
      if (y >= boundary.start && y <= boundary.end) {
        const progress = clamp01((y - boundary.start) / (boundary.end - boundary.start));
        const fadeProgress = FADE_EASE(progress * FADE_SHARE);
        opacity = boundary.toneAlt ? fadeProgress : 1 - fadeProgress;
        currentToneAlt = boundary.toneAlt;
        break;
      } else if (y < boundary.start) {
        // Before this boundary - use its start state
        opacity = boundary.toneAlt ? 0 : 1;
        currentToneAlt = boundary.toneAlt;
        break;
      }
    }

    // After all boundaries - use last boundary's end state
    if (y > fadeCache.fadeBoundaries[fadeCache.fadeBoundaries.length - 1].end) {
      const last = fadeCache.fadeBoundaries[fadeCache.fadeBoundaries.length - 1];
      opacity = last.toneAlt ? 1 : 0;
      currentToneAlt = last.toneAlt;
    }

    altToneEl.style.opacity = String(opacity);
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