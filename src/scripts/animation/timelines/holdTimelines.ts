// ============================================================
// Hold Stage Timelines — Solution, How it works, Partners, FAQ, CTA
// ============================================================

import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import type {
  HoldStage,
  RevealCollections,
  SplitCollections,
} from "../types";
import { makeLineReveal, noLineReveal } from "../utils";
import {
  SOLUTION_LEAD_IN_VH,
  SOLUTION_STEP_VH,
  SOLUTION_LEAD_OUT_VH,
  SOLUTION_TEXT_REVEAL_DELAY,
  CHALLENGE_STEP_VH,
  CHALLENGE_TAIL_VH,
  SECTION_HOLD_END,
} from "../constants";

export const buildHoldTimelines = (
  holdStages: HoldStage[],
  solutionSection: HTMLElement,
  howSection: HTMLElement,
  faqSection: HTMLElement,
  ctaSection: HTMLElement,
  reveals: RevealCollections,
  splits: SplitCollections
): void => {
  const {
    solutionEyebrow,
    solutionCards,
    solutionEyebrowWords,
    solutionWords,
    solutionCardReveals,
    solutionLeadReveal,
  } = reveals;

  // ---- Solution Timeline ----
  const solutionStage = holdStages[0];
  if (solutionStage.fits) {
    const tl = gsap.timeline({ paused: true });
    solutionStage.tl = tl;

    // Solution reveal runs over the entry travel + hold
    // Lead-in hold before carousel starts
    const leadInProgress = SOLUTION_LEAD_IN_VH / (SOLUTION_LEAD_IN_VH + SOLUTION_STEP_VH * solutionCards.length + SOLUTION_LEAD_OUT_VH);

    tl.fromTo(
      solutionEyebrowWords,
      { autoAlpha: 0, yPercent: 115, immediateRender: true },
      {
        autoAlpha: 1,
        yPercent: 0,
        duration: 0.2,
        stagger: 0.02,
        ease: "none",
      },
      SOLUTION_TEXT_REVEAL_DELAY
    );

    tl.fromTo(
      solutionWords,
      { autoAlpha: 0, yPercent: 115, immediateRender: true },
      {
        autoAlpha: 1,
        yPercent: 0,
        duration: 0.25,
        stagger: 0.015,
        ease: "none",
      },
      SOLUTION_TEXT_REVEAL_DELAY + 0.04
    );

    tl.fromTo(
      solutionCards,
      { autoAlpha: 0, y: 40, immediateRender: true },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.3,
        stagger: 0.025,
        ease: "none",
      },
      SOLUTION_TEXT_REVEAL_DELAY + 0.1
    );

    tl.set(solutionEyebrow, { opacity: 1 }, SOLUTION_TEXT_REVEAL_DELAY);

    // Solution lead lines
    if (solutionLeadReveal.anim) {
      tl.add(() => {
        solutionLeadReveal.anim?.progress(0);
      }, SOLUTION_TEXT_REVEAL_DELAY);
    }

    // Solution card body lines (revealed as cards enter via ticker)
    // The ticker seeks these based on card position
  }

  // ---- How It Works Timeline ----
  const howStage = holdStages[1];
  if (howStage.fits) {
    const tl = gsap.timeline({ paused: true });
    howStage.tl = tl;

    const eyebrows = gsap.utils.toArray<HTMLElement>(
      howSection.querySelectorAll("[data-ix='eyebrow']")
    );
    const headings = gsap.utils
      .toArray<HTMLElement>(
        howSection.querySelectorAll(
          "h1, h2, [data-ix='heading'], [data-ix='lead']"
        )
      )
      .filter((element) => !element.closest("[data-ix='large'], .card"));
    const large = gsap.utils.toArray<HTMLElement>(
      howSection.querySelectorAll("[data-ix='large']")
    );
    const small = gsap.utils.toArray<HTMLElement>(
      howSection.querySelectorAll("[data-ix='small']")
    );
    const dividers = gsap.utils.toArray<HTMLElement>(
      howSection.querySelectorAll("[data-ix='divider']")
    );

    if (eyebrows.length) {
      tl.from(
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
        splits.holdSplits.push(split);
        return split.words as HTMLElement[];
      });
      tl.from(
        words,
        { autoAlpha: 0, scale: 0.9, duration: 0.8, stagger: { amount: 0.8 } },
        0
      );
    }

    if (large.length) {
      tl.from(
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
      tl.from(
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
      tl.from(
        dividers,
        { autoAlpha: 0, duration: 0.75, ease: "power1.out" },
        1.2
      );
    }
  }

  // ---- Partners Timeline ----
  const partnersStage = holdStages[2];
  const partnersSection = holdStages[2].el;
  if (partnersStage.fits) {
    const tl = gsap.timeline({ paused: true });
    partnersStage.tl = tl;

    const eyebrows = gsap.utils.toArray<HTMLElement>(
      partnersSection.querySelectorAll("[data-ix='eyebrow']")
    );
    const headings = gsap.utils
      .toArray<HTMLElement>(
        partnersSection.querySelectorAll(
          "h1, h2, [data-ix='heading'], [data-ix='lead']"
        )
      )
      .filter((element) => !element.closest("[data-ix='large'], .card"));
    const large = gsap.utils.toArray<HTMLElement>(
      partnersSection.querySelectorAll("[data-ix='large']")
    );
    const small = gsap.utils.toArray<HTMLElement>(
      partnersSection.querySelectorAll("[data-ix='small']")
    );
    const dividers = gsap.utils.toArray<HTMLElement>(
      partnersSection.querySelectorAll("[data-ix='divider']")
    );

    if (eyebrows.length) {
      tl.from(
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
        splits.holdSplits.push(split);
        return split.words as HTMLElement[];
      });
      tl.from(
        words,
        { autoAlpha: 0, scale: 0.9, duration: 0.8, stagger: { amount: 0.8 } },
        0
      );
    }

    if (large.length) {
      tl.from(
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
      tl.from(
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
      tl.from(
        dividers,
        { autoAlpha: 0, duration: 0.75, ease: "power1.out" },
        1.2
      );
    }
  }

  // ---- FAQ Timeline ----
  const faqStage = holdStages[3];
  if (faqStage.fits) {
    const tl = gsap.timeline({ paused: true });
    faqStage.tl = tl;

    const eyebrows = gsap.utils.toArray<HTMLElement>(
      faqSection.querySelectorAll("[data-ix='eyebrow']")
    );
    const headings = gsap.utils
      .toArray<HTMLElement>(
        faqSection.querySelectorAll(
          "h1, h2, [data-ix='heading'], [data-ix='lead']"
        )
      )
      .filter((element) => !element.closest("[data-ix='large'], .card"));
    const large = gsap.utils.toArray<HTMLElement>(
      faqSection.querySelectorAll("[data-ix='large']")
    );
    const small = gsap.utils.toArray<HTMLElement>(
      faqSection.querySelectorAll("[data-ix='small']")
    );
    const dividers = gsap.utils.toArray<HTMLElement>(
      faqSection.querySelectorAll("[data-ix='divider']")
    );

    if (eyebrows.length) {
      tl.from(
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
        splits.holdSplits.push(split);
        return split.words as HTMLElement[];
      });
      tl.from(
        words,
        { autoAlpha: 0, scale: 0.9, duration: 0.8, stagger: { amount: 0.8 } },
        0
      );
    }

    if (large.length) {
      tl.from(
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
      tl.from(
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
      tl.from(
        dividers,
        { autoAlpha: 0, duration: 0.75, ease: "power1.out" },
        1.2
      );
    }
  }

  // ---- CTA Timeline ----
  const ctaStage = holdStages[4];
  if (ctaStage.fits) {
    const tl = gsap.timeline({ paused: true });
    ctaStage.tl = tl;

    const eyebrows = gsap.utils.toArray<HTMLElement>(
      ctaSection.querySelectorAll("[data-ix='eyebrow']")
    );
    const headings = gsap.utils
      .toArray<HTMLElement>(
        ctaSection.querySelectorAll(
          "h1, h2, [data-ix='heading'], [data-ix='lead']"
        )
      )
      .filter((element) => !element.closest("[data-ix='large'], .card"));
    const large = gsap.utils.toArray<HTMLElement>(
      ctaSection.querySelectorAll("[data-ix='large']")
    );
    const small = gsap.utils.toArray<HTMLElement>(
      ctaSection.querySelectorAll("[data-ix='small']")
    );
    const dividers = gsap.utils.toArray<HTMLElement>(
      ctaSection.querySelectorAll("[data-ix='divider']")
    );

    if (eyebrows.length) {
      tl.from(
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
        splits.holdSplits.push(split);
        return split.words as HTMLElement[];
      });
      tl.from(
        words,
        { autoAlpha: 0, scale: 0.9, duration: 0.8, stagger: { amount: 0.8 } },
        0
      );
    }

    if (large.length) {
      tl.from(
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
      tl.from(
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
      tl.from(
        dividers,
        { autoAlpha: 0, duration: 0.75, ease: "power1.out" },
        1.2
      );
    }
  }
};