// ============================================================
// Section Reveal Fallback — For reduced motion / mobile
// ============================================================

import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EASE, fallbackQuery } from "../constants";

export const setupSectionRevealFallback = (): (() => void) => {
  const splits: SplitText[] = [];

  const mm = gsap.matchMedia();
  mm.add(fallbackQuery, () => {
    const sections = gsap.utils.toArray<HTMLElement>(
      "[data-section]:not([data-section='hero']):not([data-section='social-proof'])"
    );

    sections.forEach((section) => {
      const eyebrows = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='eyebrow']")
      );
      const headings = gsap.utils
        .toArray<HTMLElement>(
          section.querySelectorAll(
            "h1, h2, [data-ix='heading'], [data-ix='lead']"
          )
        )
        .filter((element) => !element.closest("[data-ix='large'], .card"));
      const large = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='large']")
      );
      const small = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='small']")
      );
      const dividers = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='divider']")
      );

      const timeline = gsap.timeline({
        defaults: { ease: EASE },
        scrollTrigger: { trigger: section, start: "top 80%", once: true },
      });

      if (eyebrows.length) {
        timeline.from(
          eyebrows,
          { autoAlpha: 0, scale: 0.9, duration: 0.8, stagger: { amount: 0.8 } },
          0
        );
      }

      if (headings.length) {
        const words = headings.flatMap((element) => {
          const split = SplitText.create(element, {
            type: "words",
            mask: "words",
            aria: element.matches("h1, h2, h3, h4, h5, h6") ? "auto" : "none",
          });
          splits.push(split);
          return split.words as HTMLElement[];
        });
        timeline.from(
          words,
          { autoAlpha: 0, scale: 0.9, duration: 0.8, stagger: { amount: 0.8 } },
          0
        );
      }

      if (large.length) {
        timeline.from(
          large,
          {
            autoAlpha: 0,
            scale: 0.9,
            duration: 0.7,
            stagger: { each: 0.15 },
            clearProps: "opacity,visibility,transform",
          },
          0.6
        );
      }

      if (small.length) {
        timeline.from(
          small,
          {
            autoAlpha: 0,
            scale: 0.8,
            duration: 0.7,
            stagger: { each: 0.15 },
            clearProps: "opacity,visibility,transform",
          },
          0.6
        );
      }

      if (dividers.length) {
        timeline.from(
          dividers,
          { autoAlpha: 0, duration: 0.75, ease: "power1.out" },
          1.2
        );
      }
    });

    // Pipeline highlight
    gsap.utils.toArray<HTMLElement>("[data-pipeline]").forEach((row) => {
      const steps = row.querySelectorAll<HTMLElement>("[data-step]");
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: row, start: "top 75%", once: true },
      });
      steps.forEach((step, index) =>
        timeline.add(() => step.classList.add("is-lit"), 1 + index * 0.35)
      );
    });
  });

  return () => splits.forEach((split) => split.revert());
};