// ============================================================
// Challenge (Problem) Carousel Ticker
// ============================================================

import { gsap } from "gsap";
import type { CardLayout, StageMetrics } from "../types";
import { clamp01 } from "../utils";
import { CHALLENGE_STEP_VH, CHALLENGE_TAIL_VH } from "../constants";

interface ChallengeCarouselState {
  cards: HTMLElement[];
  viewport: HTMLElement;
  stack: HTMLElement;
  layout: CardLayout;
  metrics: StageMetrics;
  introEnd: number;
  st1: any; // ScrollTrigger
}

export interface TickerController {
  start: () => void;
  stop: () => void;
}

export const createChallengeCarouselTicker = (
  state: ChallengeCarouselState
): TickerController => {
  const { cards, viewport, stack, layout, metrics, introEnd, st1 } = state;
  let tickerActive = false;

  const tick = () => {
    if (!tickerActive) return;
    if (!st1 || !st1.isActive) return;

    const y = window.scrollY;
    if (y < introEnd) return;

    // Carousel progress: each card step = CHALLENGE_STEP_VH viewport heights
    const carouselStart = introEnd;
    const carouselEnd =
      carouselStart + CHALLENGE_STEP_VH * window.innerHeight * cards.length;
    const tailEnd = carouselEnd + CHALLENGE_TAIL_VH * window.innerHeight;

    if (y >= tailEnd) return;

    const carouselProgress = clamp01(
      (y - carouselStart) / (carouselEnd - carouselStart)
    );

    // Current card index (floating)
    const floatingIndex = carouselProgress * (cards.length - 1);
    const baseIndex = Math.floor(floatingIndex);
    const frac = floatingIndex - baseIndex;

    // Animate cards on arc
    const R = layout.rc;
    const cx = layout.cardsLeft + R;
    const cy = layout.topY0 - R;

    cards.forEach((card, i) => {
      const slotTop = layout.restTops[i];
      let angle: number;

      if (i < baseIndex) {
        // Card has exited - clamp at clip top
        angle = -Math.PI / 2;
      } else if (i === baseIndex) {
        // Current card - interpolate
        const startAngle = Math.asin(
          Math.min(1, (layout.topY0 - slotTop) / R)
        );
        const endAngle = -Math.PI / 2;
        angle = startAngle + (endAngle - startAngle) * frac;
      } else {
        // Card at rest
        angle = Math.asin(
          Math.min(1, (layout.topY0 + (i - baseIndex) * layout.pitch - slotTop) / R)
        );
      }

      const x = cx + R * Math.sin(angle);
      const yPos = cy + R * Math.cos(angle);
      const tx = x - (layout.cardsLeft + slotTop); // relative to stack
      const ty = yPos - layout.topY0;

      gsap.set(card, {
        x: tx,
        y: ty,
        rotate: (angle + Math.PI / 2) * (180 / Math.PI),
      });
    });

    // Clip viewport
    const clipY = layout.topY0 - (carouselProgress * layout.cardHeight * cards.length);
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