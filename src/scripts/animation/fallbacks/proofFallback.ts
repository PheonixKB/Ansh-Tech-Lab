// ============================================================
// Proof Fallback Animation — For reduced motion / mobile
// ============================================================

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { registerRefresh } from "../utils";

export const setupProofFallback = (
  proof: HTMLElement
): (() => void) => {
  const targets = [
    proof.querySelector<HTMLElement>("[data-proof-eyebrow]"),
    proof.querySelector<HTMLElement>("[data-proof-heading]"),
    ...proof.querySelectorAll<HTMLElement>("[data-proof-card]"),
  ].filter((target): target is HTMLElement => target !== null);

  const context = gsap.context(() => {
    gsap.fromTo(
      targets,
      { autoAlpha: 0, y: 32 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.12,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
        scrollTrigger: {
          trigger: proof,
          start: "top 80%",
          once: true,
        },
      },
    );
  }, proof);

  const removeRefresh = registerRefresh();

  return () => {
    context.revert();
    removeRefresh();
  };
};