// ============================================================
// Challenge (Problem) Carousel Ticker — Belt Implementation
// Cards ride ONE belt around the reticle at top-right corner.
// Position is one number u (in card pitches) as a function of scroll.
// ============================================================

import { gsap } from "gsap";
import type { CardLayout, StageMetrics } from "../types";
import { clamp01, snapPx } from "../utils";
import {
  CHALLENGE_STEP_VH,
  CHALLENGE_TAIL_VH,
  BASE_PIN_VH,
  HANDOFF_VH,
  INTRO_VH,
} from "../constants";
import { computeChallengeBeltPosition, computeChallengeBeltU } from "../layout";

interface ChallengeCarouselState {
  cards: HTMLElement[];
  viewport: HTMLElement;
  stack: HTMLElement;
  layout: CardLayout;
  metrics: StageMetrics;
  st1: any; // ScrollTrigger
}

export interface TickerController {
  start: () => void;
  stop: () => void;
}

export const createChallengeCarouselTicker = (
  state: ChallengeCarouselState,
): TickerController => {
  const { cards, viewport, stack, layout, metrics, st1 } = state;
  let tickerActive = false;

  const tick = () => {
    if (!tickerActive) return;
    if (!st1 || !st1.isActive) return;

    const y = window.scrollY;
    const vh = window.innerHeight;

    // Compute belt parameter u from scroll
    const u = computeChallengeBeltU(
      y,
      st1.start,
      HANDOFF_VH,
      INTRO_VH,
      getChallengeStepVH(),
      cards.length,
      vh
    );

    const R = layout.rc;
    const cx = layout.cardsLeft + R;
    const cy = layout.topY0 - R;

    cards.forEach((card, i) => {
      const pos = computeChallengeBeltPosition(i, layout, metrics, window.innerWidth);
      if (!pos.visible) {
        gsap.set(card, { visibility: "hidden" });
        return;
      }
      gsap.set(card, { visibility: "visible" });

      // Apply belt position with card text reveal based on belt index
      const beltIndex = pos.beltIndex;
      const S = layout.visibleCount;
      const lastSlot = S - 1;

      // Text reveal: over the last pitch of travel to the card's final slot
      const slotJ = Math.min(i, lastSlot);
      const textLocal = clamp01(1 - (beltIndex - slotJ));

      gsap.set(card, {
        x: pos.x,
        y: pos.y,
        visibility: "visible",
      });

      // Title unit swipes up first, then masked sentence lines
      const titleEl = card.querySelector(".challenge-note__link") as HTMLElement;
      const bodyEl = card.querySelector(".challenge-note__body") as HTMLElement;
      if (titleEl) {
        gsap.set(titleEl, {
          yPercent: (1 - textLocal) * 100,
          autoAlpha: textLocal,
        });
      }
      if (bodyEl) {
        gsap.set(bodyEl, {
          yPercent: Math.max(0, (1 - textLocal) * 100),
          autoAlpha: textLocal,
        });
      }
    });

    // Clip viewport: top follows the belt progress
    const beltProgress = clamp01(u / (cards.length - 1));
    const clipY = layout.topY0 - beltProgress * layout.cardHeight * cards.length;
    viewport.style.setProperty("--clip-y", `${clipY}px`);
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

// Import pace function (avoid circular dependency)
import { getChallengeStepVH } from "../constants";