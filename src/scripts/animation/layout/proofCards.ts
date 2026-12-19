// ============================================================
// Proof Cards Layout — Sync proof card positions with reticle arc
// ============================================================

import { gsap } from "gsap";
import type { StageMetrics } from "../types";
import { snapPx, cornerPoint, getVW } from "../utils";

// Proof cards sit left of the reticle's outer ring, stepped
// to follow its arc: each card's bottom-right corner (the
// point nearest the proof-corner centre) is kept
// targetClearance outside the ring, so upper cards sit
// further right than lower ones. The column width is
// whatever remains between the header logo edge and the
// bottom card's right edge, capped at the natural width;
// per-card offsets are relative shifts from that column
// position (CSS margin-left via --proof-card-offset, set
// here through the CSSOM). If less than MIN_CARDS_WIDTH
// remains for the bottom card, the ring itself shrinks
// (floor on the ring radius) instead of letting the cards
// overlap it. Right edges are clamped at the right page
// padding (symmetric to the logo edge).
// Three passes: width changes rewrap card text, which moves
// the gaps the offsets derive from.

const MIN_CARDS_WIDTH = 320;
const TARGET_CLEARANCE = 24 + 3; // RING_CLEARANCE_PX + 3
const PROOF_CORNER = "bottom-right";

export const syncProofCards = (
  stage: HTMLElement,
  proof: HTMLElement,
  proofCards: HTMLElement[],
  metrics: StageMetrics,
  isStaged: boolean
): void => {
  if (!isStaged) return;
  const bottomCard = proofCards[proofCards.length - 1];
  const inner = proof.querySelector<HTMLElement>("[data-proof-content] > div");
  if (!bottomCard || !inner) return;

  const vw = getVW();
  const innerStyle = getComputedStyle(inner);
  const naturalWidth =
    inner.getBoundingClientRect().width -
    (Number.parseFloat(innerStyle.paddingLeft) || 0) -
    (Number.parseFloat(innerStyle.paddingRight) || 0);
  const logo = document.querySelector<HTMLElement>("header a");
  const logoEdge = logo ? logo.getBoundingClientRect().left : 24;

  const measureGapFor = (card: HTMLElement): number => {
    // Natural card bottom: exclude the reveal tween's y
    // transform (cards sit at y=40 until the proof reveal),
    // otherwise the gap is underestimated by that offset.
    const cardTransform = new DOMMatrixReadOnly(
      getComputedStyle(card).transform
    );
    return (
      stage.getBoundingClientRect().bottom -
      (card.getBoundingClientRect().bottom - cardTransform.f)
    );
  };

  const dxFor = (radius: number, gap: number): number =>
    Math.sqrt(Math.max(0, (radius + TARGET_CLEARANCE) ** 2 - gap * gap));

  let ringRadius = metrics.ringRadiusPx;
  let floored = false;

  for (let pass = 0; pass < 3; pass++) {
    const gaps = proofCards.map(measureGapFor);
    const bottomGap = gaps[gaps.length - 1];
    let dxBottom = dxFor(ringRadius, bottomGap);
    let available = vw - dxBottom - logoEdge;

    if (available < MIN_CARDS_WIDTH) {
      const needDx = Math.max(0, vw - MIN_CARDS_WIDTH - logoEdge);
      ringRadius = Math.max(
        0,
        Math.sqrt(needDx * needDx + bottomGap * bottomGap) - TARGET_CLEARANCE
      );
      floored = true;
      dxBottom = dxFor(ringRadius, bottomGap);
      available = vw - dxBottom - logoEdge;
    }

    stage.style.setProperty("--proof-cards-dx", `${dxBottom}px`);
    stage.style.setProperty(
      "--proof-cards-width",
      `${Math.min(naturalWidth, Math.max(0, available))}px`
    );

    const bottomRightEdge = vw - dxBottom;
    proofCards.forEach((card, index) => {
      const rightEdge = Math.min(
        vw - dxFor(ringRadius, gaps[index]),
        vw - logoEdge
      );
      card.style.setProperty(
        "--proof-card-offset",
        `${Math.max(0, rightEdge - bottomRightEdge)}px`
      );
    });
  }

  if (floored) {
    stage.style.setProperty("--reticle-ring-radius", `${ringRadius}px`);
    metrics.ringRadiusPx = ringRadius;
    metrics.proofScale =
      (ringRadius * 600) /
      (290 * 1364); // RING_OUTER_UNITS / 600 * PROOF_RETICLE_SIZE
    metrics.problemScale =
      metrics.proofScale * (2 / 2.2); // PROBLEM_SCALE_VISUAL / PROOF_SCALE_MAX
  } else {
    stage.style.removeProperty("--reticle-ring-radius");
  }
};