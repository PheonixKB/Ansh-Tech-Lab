// ============================================================
// Challenge (Problem) Carousel Layout
// ============================================================

import { gsap } from "gsap";
import type { StageMetrics, CardLayout } from "../types";
import { snapPx, getVW, cornerPoint } from "../utils";

const CHALLENGE_REST_GAP_PX = 16;
const RING_CLEARANCE_PX = 24;
const RING_OUTER_UNITS = 290;
const PROOF_RETICLE_SIZE = 1364;
const PROBLEM_SCALE_VISUAL = 2;
const PROOF_SCALE_MAX = 2.2;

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