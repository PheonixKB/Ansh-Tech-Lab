// ============================================================
// Solution Carousel Layout (mirrored from Problem)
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

  // Text column on the right (black box): left edge at 62% vw
  // (about 1178px at 1900px), right edge at page right padding.
  // Cards column on the left: cards ride the ring arc, their
  // right edge at the top slot must stay inside the outer boundary
  // at about 52% vw (985px at 1900px). The card width is derived
  // from the available space between the ring + clearance and the
  // outer boundary (52% vw), capped at ~375px, min 340px.
  const textColumnLeft = isBig ? vw * 0.62 : 0;
  const cardsOuterBoundary = isBig ? vw * 0.52 : vw;
  const rawCardsRight = solutionRingRadius + RING_CLEARANCE_PX;
  const availableWidth = cardsOuterBoundary - rawCardsRight;
  layout.cardsLeft = snapPx(rawCardsRight);
  layout.cardWidth = snapPx(Math.min(Math.max(340, availableWidth), 375));
  solutionStack.style.marginLeft = `${layout.cardsLeft}px`;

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
        solutionCards.length,
        fit < 0 ? 1 : 1 + Math.floor(fit / layout.pitch)
      )
    );

    // Layout tops within the stack (actual per-card heights
    // plus the flex gap; offsetHeight ignores transforms).
    let restTop = 0;
    layout.restTops = solutionCards.map((card) => {
      const top = restTop;
      restTop += card.offsetHeight + gap;
      return top;
    });
  }

  // Actual stack left edge (the stack itself carries no
  // transform, so this excludes the cards' carousel x),
  // snapped to whole device pixels like the margin above.
  const stackLeft = solutionStack.getBoundingClientRect().left;
  if (Number.isFinite(stackLeft)) layout.cardsLeft = snapPx(stackLeft);
};