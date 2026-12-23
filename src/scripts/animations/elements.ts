import { gsap } from "gsap";
import type { StageElements } from "./types";

export function collectStageElements(): StageElements | null {
  const stage = document.querySelector<HTMLElement>("[data-hero-stage]");
  const hero = stage?.querySelector<HTMLElement>("[data-section='hero']");
  const proof = stage?.querySelector<HTMLElement>(
    "[data-section='social-proof']",
  );
  const problem = document.querySelector<HTMLElement>(
    "[data-section='problem']",
  );
  const solutionSection = document.querySelector<HTMLElement>(
    "[data-section='solution']",
  );
  const howSection = document.querySelector<HTMLElement>(
    "[data-section='how-it-works']",
  );
  const partnersSection = document.querySelector<HTMLElement>(
    "[data-section='partners']",
  );
  const faqSection = document.querySelector<HTMLElement>(
    "[data-section='faq']",
  );
  const ctaSection = document.querySelector<HTMLElement>(
    '[data-section="cta"]',
  );
  const reticleWrapper = stage?.querySelector<HTMLElement>("[data-hero-bg]");
  const reticle = reticleWrapper?.querySelector<HTMLElement>(".scope");
  const header = document.querySelector<HTMLElement>("header");

  if (
    !stage ||
    !hero ||
    !proof ||
    !problem ||
    !solutionSection ||
    !howSection ||
    !partnersSection ||
    !faqSection ||
    !ctaSection ||
    !reticleWrapper ||
    !reticle ||
    !header
  ) {
    return null;
  }

  const heroText = gsap.utils.toArray<HTMLElement>(
    stage.querySelectorAll("[data-hero-fade]"),
  );
  const proofEyebrow = proof.querySelector<HTMLElement>("[data-proof-eyebrow]");
  const proofHeading = proof.querySelector<HTMLElement>("[data-proof-heading]");
  const proofCards = gsap.utils.toArray<HTMLElement>(
    proof.querySelectorAll("[data-proof-card]"),
  );
  const proofBackground = proof.querySelector<HTMLElement>("[data-proof-bg]");
  const problemEyebrow = problem.querySelector<HTMLElement>(
    "[data-ix='eyebrow']",
  );
  const problemHeading = problem.querySelector<HTMLElement>("h2");
  const problemLead = problem.querySelector<HTMLElement>("[data-ix='lead']");
  const problemCards = gsap.utils.toArray<HTMLElement>(
    problem.querySelectorAll("[data-ix='large']"),
  );
  const problemViewport = problem.querySelector<HTMLElement>(
    ".challenge-viewport",
  );
  const problemStack = problem.querySelector<HTMLElement>(".challenge-stack");
  const solutionEyebrow = solutionSection.querySelector<HTMLElement>(
    "[data-ix='eyebrow']",
  );
  const solutionHeading = solutionSection.querySelector<HTMLElement>("h2");
  const solutionLead =
    solutionSection.querySelector<HTMLElement>("[data-ix='lead']");
  const solutionCards = gsap.utils.toArray<HTMLElement>(
    solutionSection.querySelectorAll("[data-ix='large']"),
  );
  const solutionViewport =
    solutionSection.querySelector<HTMLElement>(".solution-viewport");
  const solutionStack =
    solutionSection.querySelector<HTMLElement>(".solution-stack");

  if (
    !proofEyebrow ||
    !proofHeading ||
    !proofBackground ||
    !problemEyebrow ||
    !problemHeading ||
    !problemLead ||
    !problemViewport ||
    !problemStack ||
    !solutionEyebrow ||
    !solutionHeading ||
    !solutionLead ||
    !solutionViewport ||
    !solutionStack
  ) {
    return null;
  }

  return {
    stage,
    hero,
    proof,
    problem,
    solutionSection,
    howSection,
    partnersSection,
    faqSection,
    ctaSection,
    reticleWrapper,
    reticle,
    header,
    heroText,
    proofEyebrow,
    proofHeading,
    proofCards,
    proofBackground,
    problemEyebrow,
    problemHeading,
    problemLead,
    problemCards,
    problemViewport,
    problemStack,
    solutionEyebrow,
    solutionHeading,
    solutionLead,
    solutionCards,
    solutionViewport,
    solutionStack,
  };
}
