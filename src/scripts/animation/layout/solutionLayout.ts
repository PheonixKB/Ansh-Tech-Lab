// ============================================================
// Solution Carousel Layout — Mirrored Belt Implementation
// Cards ride a belt around the reticle at top-left corner,
// entering at the left gate. Text block on the right, right-aligned.
// ============================================================

import { gsap } from "gsap";
import type { StageMetrics, CardLayout } from "../types";
import { snapPx, getVW, cornerPoint, clamp01 } from "../utils";

const CHALLENGE_REST_GAP_PX = 16;
const RING_CLEARANCE_PX = 24;
const RING_OUTER_UNITS = 290;
const PROOF_RETICLE_SIZE = 1364;
const PROBLEM_SCALE_VISUAL = 2;
const PROOF_SCALE_MAX = 2.2;

interface BeltCardPosition {
  x: number;
  y: number;
  rotate: number;
  visible: boolean;
  beltIndex: number;
}

export const syncSolutionLayout = (
  solutionSection: HTMLElement,
  solutionViewport: HTMLElement,
  solutionStack: HTMLElement,
  solutionCards: HTMLElement[],
  solutionLead: HTMLElement | null,
  metrics: StageMetrics,
  isStaged: boolean,
  layout: CardLayout
): void => {
  if (!isStaged) return;
  if (!solutionViewport || !solutionStack || !solutionCards.length) return;

  const vw = getVW();
  const isBig = vw >= 1200;

  const solutionRingRadius =
    (RING_OUTER_UNITS / 600) * PROOF_RETICLE_SIZE * metrics.problemScale;
  layout.rc = solutionRingRadius + RING_CLEARANCE_PX;

  // Text column on the right (black box): right-aligned
  // Right edge at page right padding (1.5rem from 1024px)
  // Width about 30% of screen, heading wraps to 3-4 lines
  // Left edge stays at least 24px clear of card column and reticle ring
  const pageRightPadding = isBig ? 1.5 * 16 : 1 * 16; // 1.5rem from 1024px, 1rem below
  const textBlockRight = vw - pageRightPadding;
  const textBlockWidth = isBig ? vw * 0.30 : vw * 0.9;
  const textBlockLeft = textBlockRight - textBlockWidth;

  // Cards column on the left: cards ride the ring arc
  // Right edge at most 66% of width (cardsOuterBoundary)
  const cardsOuterBoundary = isBig ? vw * 0.66 : vw;
  const rawCardsRight = solutionRingRadius + RING_CLEARANCE_PX;
  const availableWidth = cardsOuterBoundary - rawCardsRight;
  layout.cardsLeft = snapPx(rawCardsRight);
  layout.cardWidth = snapPx(Math.min(Math.max(340, availableWidth), 375));
  solutionStack.style.marginLeft = `${layout.cardsLeft}px`;

  // Apply text block positioning
  solutionSection.style.setProperty("--solution-text-right", `${pageRightPadding}px`);
  solutionSection.style.setProperty("--solution-text-width", `${textBlockWidth}px`);

  // SMALL clip top: the lead's bottom edge, from the section top.
  let clipTop = 0;
  if (!isBig && solutionLead) {
    let top = 0;
    let node: HTMLElement | null = solutionLead;
    while (node && node !== solutionSection) {
      top += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    clipTop = top + solutionLead.offsetHeight;
  }

  layout.topY0 =
    metrics.headerHeight + (isBig ? 0 : clipTop) + CHALLENGE_REST_GAP_PX;

  if (isBig) {
    solutionSection.style.removeProperty("--solution-clip-top");
  } else {
    solutionSection.style.setProperty("--solution-clip-top", `${clipTop}px`);
  }

  for (let pass = 0; pass < 3; pass++) {
    solutionSection.style.setProperty(
      "--solution-card-width",
      `${layout.cardWidth}px`
    );
    const gap =
      Number.parseFloat(getComputedStyle(solutionStack).rowGap) || 24;
    const cardHeight = Math.max(
      ...solutionCards.map((card) => card.offsetHeight)
    );
    layout.pitch = Math.max(1, cardHeight + gap);
    layout.cardHeight = cardHeight;

    // Visible slots by true fit
    const fit =
      window.innerHeight -
      CHALLENGE_REST_GAP_PX -
      layout.topY0 -
      cardHeight;
    layout.visibleCount = Math.max(
      1,
      Math.min(
        solutionCards.length,
        fit < 0 ? 1 : 1 + Math.floor(fit / layout.pitch)
      )
    );

    // Layout tops within the stack
    let restTop = 0;
    layout.restTops = solutionCards.map((card) => {
      const top = restTop;
      restTop += card.offsetHeight + gap;
      return top;
    });
  }

  // Actual stack left edge
  const stackLeft = solutionStack.getBoundingClientRect().left;
  if (Number.isFinite(stackLeft)) layout.cardsLeft = snapPx(stackLeft);
};

/**
 * Compute belt card position for Solution (mirrored from Challenge).
 * Belt around top-left corner, cards enter from LEFT gate.
 */
export const computeSolutionBeltPosition = (
  i: number,
  layout: CardLayout,
  metrics: StageMetrics,
  vw: number
): BeltCardPosition => {
  const { rc, cardsLeft, cardWidth, topY0, pitch, visibleCount } = layout;
  const S = visibleCount;
  const lastSlot = S - 1;
  const headerBottom = metrics.headerHeight;

  // Circle center is at top-left corner under header
  const cx = 0;
  const cy = headerBottom;

  // Circle formula: x = cx + sqrt(Rc^2 - (y - cy)^2)
  const circleX = (cornerY: number): number => {
    const dyC = cornerY - cy;
    const inside = rc * rc - dyC * dyC;
    return inside > 0 ? Math.sqrt(inside) : 0;
  };

  if (i <= lastSlot) {
    // Slot on the circle
    const cornerY = topY0 + i * pitch;
    return {
      x: circleX(cornerY) - cardsLeft,
      y: cornerY - topY0,
      rotate: 0,
      visible: true,
      beltIndex: i,
    };
  }

  // Gate segment: card rises diagonally from below-left into the last slot
  const f = clamp01(i - lastSlot);
  const slotY = topY0 + lastSlot * pitch;
  const slotX = circleX(slotY);
  const gateX = -cardWidth; // Staging point at left edge - card width
  const gateY = slotY + layout.cardHeight;

  // X lags mildly (power on the segment fraction)
  const fx = Math.pow(f, 1.5);

  return {
    x: slotX + (gateX - slotX) * fx - cardsLeft,
    y: slotY + (gateY - slotY) * f - topY0,
    rotate: 0,
    visible: true,
    beltIndex: i,
  };
};

/**
 * Compute the belt parameter u for Solution (mirrored from Challenge).
 */
export const computeSolutionBeltU = (
  scrollY: number,
  st1Start: number,
  solutionPinStart: number,
  solutionPinEnd: number,
  leadInVH: number,
  stepVH: number,
  leadOutVH: number,
  cardCount: number,
  vh: number
): number => {
  const leadInEnd = solutionPinStart + leadInVH * vh;
  const carouselStart = leadInEnd;
  const carouselEnd = carouselStart + stepVH * vh * cardCount;
  const leadOutEnd = carouselEnd + leadOutVH * vh;

  if (scrollY < solutionPinStart) {
    return -cardCount; // All cards waiting at gate
  } else if (scrollY < leadInEnd) {
    // Lead-in: u goes from -S to 0
    const p = (scrollY - solutionPinStart) / Math.max(1, leadInVH * vh);
    return -cardCount + p * cardCount;
  } else if (scrollY < carouselEnd) {
    // Carousel: each step advances u by 1
    const p = (scrollY - carouselStart) / Math.max(1, stepVH * vh);
    return Math.min(cardCount - 1, p * (cardCount - 1));
  } else if (scrollY < leadOutEnd) {
    return cardCount - 1; // Lead-out hold
  } else {
    return cardCount - 1; // All cards have passed
  }
};