// ============================================================
// Solution Carousel Ticker (mirrored from Problem)
// ============================================================

import { gsap } from "gsap";
import type { CardLayout, StageMetrics, HoldStage } from "../types";
import { clamp01 } from "../utils";
import { SOLUTION_STEP_VH, SOLUTION_LEAD_OUT_VH } from "../constants";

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
  state: SolutionCarouselState
): TickerController => {
  const { cards, viewport, stack, layout, metrics, solutionStage } = state;
  let tickerActive = false;

  const tick = () => {
    if (!tickerActive) return;
    if (!solutionStage.pin || !solutionStage.pin.isActive) return;

    const pin = solutionStage.pin;
    const pinProgress = clamp01(
      (window.scrollY - pin.start) / (pin.end - pin.start)
    );

    // Solution carousel starts after lead-in
    const leadInProgress = 0; // SOLUTION_LEAD_IN_VH / totalPinVH (computed dynamically)
    // For simplicity, we use the pin progress directly
    // The actual lead-in is handled by the pin end calculation

    const carouselProgress = pinProgress;
    const floatingIndex = carouselProgress * (cards.length - 1);
    const baseIndex = Math.floor(floatingIndex);
    const frac = floatingIndex - baseIndex;

    // Animate cards on arc (top-left corner, cards on left)
    const R = layout.rc;
    const cx = layout.cardsLeft - R; // center is to the left of cards
    const cy = layout.topY0 - R;

    cards.forEach((card, i) => {
      const slotTop = layout.restTops[i];
      let angle: number;

      if (i < baseIndex) {
        // Card has entered fully
        angle = -Math.PI / 2;
      } else if (i === baseIndex) {
        // Current card - interpolate
        const startAngle = Math.PI / 2; // entering from left
        const endAngle = -Math.PI / 2;
        angle = startAngle + (endAngle - startAngle) * frac;
      } else {
        // Card waiting to enter
        angle = Math.PI / 2;
      }

      const x = cx + R * Math.sin(angle);
      const yPos = cy + R * Math.cos(angle);
      const tx = x - layout.cardsLeft; // relative to stack
      const ty = yPos - layout.topY0;

      gsap.set(card, {
        x: tx,
        y: ty,
        rotate: (angle + Math.PI / 2) * (180 / Math.PI),
      });
    });

    // Clip viewport (from top)
    const clipY = layout.topY0 - carouselProgress * layout.cardHeight * cards.length;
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