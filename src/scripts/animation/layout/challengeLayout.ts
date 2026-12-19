// ============================================================
// Challenge (Problem) Carousel Layout — Belt Implementation
// Cards ride ONE belt around the reticle at top-right corner,
// entering at the right gate. Position is one number u (in card
// pitches) as a function of scroll.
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
  // Belt index i = j - u, where u is the belt parameter
  beltIndex: number;
}

export const syncChallengeLayout = (
  stage: HTMLElement,
  problem: HTMLElement,
  problemViewport: HTMLElement,
  problemStack: HTMLElement,
  problemCards: HTMLElement[],
  problemLead: HTMLElement | null,
  metrics: StageMetrics,
  isStaged: boolean,
  layout: CardLayout
): void => {
  if (!isStaged) return;
  if (!problemViewport || !problemStack || !problemCards.length) return;

  const vw = getVW();
  const isBig = vw >= 1200;
  const logo = document.querySelector<HTMLElement>("header a");
  const logoEdge = logo ? logo.getBoundingClientRect().left : 24;

  const problemRingRadius =
    (RING_OUTER_UNITS / 600) * PROOF_RETICLE_SIZE * metrics.problemScale;
  layout.rc = problemRingRadius + RING_CLEARANCE_PX;

  // Cards column on the right: right edge at the reticle ring + clearance
  const rawCardsLeft = isBig ? vw * 0.47 : logoEdge;
  layout.cardsLeft = snapPx(rawCardsLeft);
  layout.cardWidth = snapPx(
    Math.max(0, vw - problemRingRadius - RING_CLEARANCE_PX - rawCardsLeft)
  );
  problemStack.style.marginLeft = `${layout.cardsLeft}px`;

  // SMALL clip top: the lead's bottom edge, from the section top.
  let clipTop = 0;
  if (!isBig && problemLead) {
    let top = 0;
    let node: HTMLElement | null = problemLead;
    while (node && node !== problem) {
      top += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    clipTop = top + problemLead.offsetHeight;
  }

  layout.topY0 =
    metrics.headerHeight + (isBig ? 0 : clipTop) + CHALLENGE_REST_GAP_PX;

  if (isBig) {
    problem.style.removeProperty("--challenge-clip-top");
  } else {
    problem.style.setProperty("--challenge-clip-top", `${clipTop}px`);
  }

  for (let pass = 0; pass < 3; pass++) {
    problem.style.setProperty("--challenge-card-width", `${layout.cardWidth}px`);
    const gap =
      Number.parseFloat(getComputedStyle(problemStack).rowGap) || 24;
    const cardHeight = Math.max(
      ...problemCards.map((card) => card.offsetHeight)
    );
    layout.pitch = Math.max(1, cardHeight + gap);
    layout.cardHeight = cardHeight;

    // Visible slots by true fit: slot j fits when its bottom
    // edge (first slot top + j pitches + card height) ends at
    // least one rest gap above the viewport bottom.
    const fit =
      window.innerHeight -
      CHALLENGE_REST_GAP_PX -
      layout.topY0 -
      cardHeight;
    layout.visibleCount = Math.max(
      1,
      Math.min(
        problemCards.length,
        fit < 0 ? 1 : 1 + Math.floor(fit / layout.pitch)
      )
    );

    // Layout tops within the stack (actual per-card heights
    // plus the flex gap; offsetHeight ignores transforms).
    let restTop = 0;
    layout.restTops = problemCards.map((card) => {
      const top = restTop;
      restTop += card.offsetHeight + gap;
      return top;
    });
  }

  // Actual stack left edge (the stack itself carries no
  // transform, so this excludes the cards' carousel x),
  // snapped to whole device pixels like the margin above.
  const stackLeft = problemStack.getBoundingClientRect().left;
  if (Number.isFinite(stackLeft)) layout.cardsLeft = snapPx(stackLeft);
};

/**
 * Compute belt card position for a given belt index i.
 * The belt has three segments:
 * 1. i <= S-1: slots on the circle radius Rc around the corner
 * 2. S-1 < i <= S: gate segment from last slot to staging point
 * 3. i > S: parked at staging point G (outside right edge)
 */
export const computeChallengeBeltPosition = (
  i: number,
  layout: CardLayout,
  metrics: StageMetrics,
  vw: number
): BeltCardPosition => {
  const { rc, cardsLeft, cardWidth, topY0, pitch, visibleCount } = layout;
  const S = visibleCount;
  const lastSlot = S - 1;
  const headerBottom = metrics.headerHeight;
  const vh = window.innerHeight;

  // Circle center is at top-right corner under header
  const cx = vw;
  const cy = headerBottom;

  // Circle formula: x = cx - sqrt(Rc^2 - (y - cy)^2)
  const circleX = (cornerY: number): number => {
    const dyC = cornerY - cy;
    const inside = rc * rc - dyC * dyC;
    return inside > 0 ? vw - Math.sqrt(inside) : vw;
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

  // Gate segment: card rises diagonally from below-right into the last slot
  const f = clamp01(i - lastSlot);
  const slotY = topY0 + lastSlot * pitch;
  const slotX = circleX(slotY);
  const gateX = vw + cardWidth; // Staging point at right edge + card width
  const gateY = slotY + layout.cardHeight;

  // X lags mildly (power on the segment fraction) so the card eases in from the right edge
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
 * Compute the belt parameter u (in pitches) as a pure function of scroll.
 * During hand-off: u goes from -S to 0 (cards emerge in order)
 * During intro hold: u = 0
 * During carousel: each step advances u by 1
 */
export const computeChallengeBeltU = (
  scrollY: number,
  st1Start: number,
  handoffVH: number,
  introVH: number,
  stepVH: number,
  cardCount: number,
  vh: number
): number => {
  const handoffStart = st1Start + 4.5 * vh; // BASE_PIN_VH
  const handoffEnd = handoffStart + handoffVH * vh;
  const introEnd = handoffEnd + introVH * vh;
  const carouselStart = introEnd;
  const carouselEnd = carouselStart + stepVH * vh * cardCount;

  if (scrollY < handoffStart) {
    return -cardCount; // All cards waiting at gate
  } else if (scrollY < handoffEnd) {
    // Hand-off: u goes from -S to 0
    const p = (scrollY - handoffStart) / Math.max(1, handoffVH * vh);
    return -cardCount + p * cardCount;
  } else if (scrollY < introEnd) {
    return 0; // Intro hold
  } else if (scrollY < carouselEnd) {
    // Carousel: each step advances u by 1
    const p = (scrollY - carouselStart) / Math.max(1, stepVH * vh);
    return Math.min(cardCount - 1, p * (cardCount - 1));
  } else {
    return cardCount - 1; // All cards have passed
  }
};