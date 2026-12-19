// ============================================================
// Pipeline Highlight Timeline — Row step highlighting
// ============================================================

import { gsap } from "gsap";

export const buildPipelineHighlight = (): (() => void) => {
  const splits: SplitText[] = [];

  gsap.utils.toArray<HTMLElement>("[data-pipeline]").forEach((row) => {
    const steps = row.querySelectorAll<HTMLElement>("[data-step]");
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: row, start: "top 75%", once: true },
    });
    steps.forEach((step, index) =>
      timeline.add(() => step.classList.add("is-lit"), 1 + index * 0.35)
    );
  });

  return () => splits.forEach((split) => split.revert());
};