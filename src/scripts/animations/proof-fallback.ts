import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

const EASE = "power2.out";

export function registerRefresh(): () => void {
  let active = true;
  const refresh = () => ScrollTrigger.refresh();

  window.addEventListener("resize", refresh);
  document.fonts.ready.then(() => {
    if (active) refresh();
  });

  return () => {
    active = false;
    window.removeEventListener("resize", refresh);
  };
}

export function setupProofFallback(proof: HTMLElement): () => void {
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
        ease: EASE,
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
}
