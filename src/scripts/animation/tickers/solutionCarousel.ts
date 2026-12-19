// ============================================================
// Solution Carousel Ticker — Mirrored Belt Implementation
// Cards ride a belt around the reticle at top-left corner,
// entering at the left gate. Text block on the right stays still.
// ============================================================

import { gsap } from "gsap";
import type { CardLayout, StageMetrics, HoldStage } from "../types";
import { clamp01, snapPx } from "../utils";
import {
  SOLUTION_STEP_VH,
  SOLUTION_LEAD_IN_VH,
  SOLUTION_LEAD_OUT_VH,
} from "../constants";
import { computeSolutionBeltPosition, computeSolutionBeltU } from "../layout";

interface SolutionCarouselState {
  cards: HTMLElement[];
  viewport: HTMLElement;
  stack: HTMLElement;
  layout: CardLayout;
  metrics: StageMetrics;
  solutionStage: HoldStage;
}

export interface TickerController {
  start: () => void;
  stop: () => void;
}

export const createSolutionCarouselTicker = (
  state: SolutionCarouselState,
): TickerController => {
  const { cards, viewport, stack, layout, metrics, solutionStage } = state;
  let tickerActive = false;

  const tick = () => {
    if (!tickerActive) return;
    if (!solutionStage.pin || !solutionStage.pin.isActive) return;

    const pin = solutionStage.pin;
    const y = window.scrollY;
    const vh = window.innerHeight;

    // Compute belt parameter u from scroll
    const u = computeSolutionBeltU(
      y,
      pin.start,
      pin.start,
      pin.end,
      SOLUTION_LEAD_IN_VH,
      SOLUTION_STEP_VH,
      SOLUTION_LEAD_OUT_VH,
      cards.length,
      vh
    );

    const R = layout.rc;

    cards.forEach((card, i) => {
      const pos = computeSolutionBeltPosition(i, layout, metrics, window.innerWidth);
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
      const titleEl = card.querySelector(".solution-note__name a") as HTMLElement;
      const bodyEl = card.querySelector(".solution-note__body") as HTMLElement;
      const ctaEl = card.querySelector(".solution-note__cta") as HTMLElement;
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
      if (ctaEl) {
        gsap.set(ctaEl, {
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