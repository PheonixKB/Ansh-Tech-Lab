import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

export function addGenericReveals(mm: any): void {
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const splits: SplitText[] = [];
    const timelines: gsap.core.Timeline[] = [];

    gsap.utils.toArray<HTMLElement>(".section").forEach((section) => {
      if (section.closest("[data-hero-stage]")) return;
      // The hero is visible immediately on load; it does not use the
      // scroll reveal so the first screen is never hidden at scroll 0.
      if (section.hasAttribute("data-static")) return;
      if (section.classList.contains("is-staged")) return;

      const eyebrows = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='eyebrow']"),
      );
      const headings = gsap.utils
        .toArray<HTMLElement>(
          section.querySelectorAll(
            "h1, h2, [data-ix='heading'], [data-ix='lead']",
          ),
        )
        .filter((element) => !element.closest("[data-ix='large'], .card"));
      const large = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='large']"),
      );
      const small = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='small']"),
      );
      const dividers = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-ix='divider']"),
      );

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top 85%",
          end: "top 30%",
          scrub: true,
        },
      });
      timelines.push(tl);

      const addWords = (elements: HTMLElement[], position: number) => {
        if (!elements.length) return;
        const words: HTMLElement[] = [];
        elements.forEach((element) => {
          const isHeading = element.matches("h1, h2, h3, h4, h5, h6");
          const split = SplitText.create(element, {
            type: "words",
            mask: "words",
            aria: isHeading ? "auto" : "none",
          });
          splits.push(split);
          words.push(...(split.words as HTMLElement[]));
        });
        tl.from(
          words,
          {
            yPercent: 115,
            autoAlpha: 0,
            duration: 0.6,
            ease: "none",
            stagger: 0.1,
          },
          position,
        );
      };

      addWords(eyebrows, 0);
      addWords(headings, 0);

      if (large.length) {
        tl.from(
          large,
          { autoAlpha: 0, y: 36, duration: 0.6, ease: "none", stagger: 0.15 },
          0.35,
        );
      }

      if (small.length) {
        tl.from(
          small,
          { autoAlpha: 0, y: 24, duration: 0.6, ease: "none", stagger: 0.15 },
          0.35,
        );
      }

      if (dividers.length) {
        tl.from(
          dividers,
          { autoAlpha: 0, scaleX: 0, duration: 0.6, ease: "power1.out" },
          0.7,
        );
      }
    });

    gsap.utils.toArray<HTMLElement>("[data-pipeline]").forEach((row) => {
      const steps = row.querySelectorAll<HTMLElement>("[data-step]");
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: row, start: "top 75%", once: true },
      });
      steps.forEach((step, index) =>
        timeline.add(() => step.classList.add("is-lit"), 1 + index * 0.35),
      );
    });

    return () => {
      timelines.forEach((tl) => tl.scrollTrigger?.kill());
      splits.forEach((split) => split.revert());
    };
  });
}
