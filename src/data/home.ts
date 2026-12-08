import { solutions } from "./solutions";

/*
  Home page content, in the order the sections appear on the page.
  Section order follows the "perfect landing page" structure:
    Hero > Social proof > Problem > Solution / value > How it works > FAQs > CTA
  Every line here is taken from design.md, idea.md or solutions.ts. Nothing is invented.
  Do not add statistics, testimonials, logos or certifications until the admins approve them
  (AGENTS.md hard rule 2).
*/

export const hero = {
  eyebrow: "Digital forensics, OSINT and cyber-intelligence",
  title: "From complex digital data to actionable legal evidence",
  lead: "Intelligence platforms and forensic tools for the teams that turn fragmented digital traces into meaningful investigative insight.",
  primary: { label: "Request a Demo", href: "/contact/" },
  secondary: { label: "Explore Solutions", href: "/solutions/" },
};

// TODO(content): add partner logos, agency counts or testimonials here only after
// an admin records written permission and the figures are verified (security.md section 12).
export const socialProof = {
  eyebrow: "01 / Built on specialist experience",
  title: "Built by specialists in digital investigation.",
  items: [
    {
      label: "10+ years in cyber forensics",
      body: "Our team brings together white-hat hackers, forensic analysts and software engineers.",
    },
    {
      label: "Built for investigative workflows",
      body: "One framework runs through every solution: collect, correlate, analyze and report.",
    },
    {
      label: "Law enforcement & corporate security",
      body: "Police, forensic laboratories, government investigators and corporate security teams.",
    },
  ],
};

export const problem = {
  eyebrow: "02 / The challenge",
  title: "Fragmented digital traces slow investigations down.",
  lead: "Relevant information rarely lives in one place. Investigators and security teams need to move beyond isolated signals to understand how sources, entities and activity connect.",
  // One pain point per solution, read straight from solutions.ts so the two never drift apart.
  points: solutions.map((s) => ({
    label: s.name,
    text: s.challenge.title,
  })),
};

export const solution = {
  eyebrow: "03 / The solution",
  title: "Specialized tools. One investigative purpose.",
  lead: "Four solutions across collection, correlation and analysis, built for investigation teams.",
  audiences: [
    { label: "For law enforcement", href: "/solutions/#law-enforcement" },
    { label: "For corporate security", href: "/solutions/#corporate-security" },
  ],
};

export const howItWorks = {
  eyebrow: "04 / How it works",
  title: "A clear path through complex data.",
  lead: "A common investigative framework connects collection, context, analysis and reporting across our solutions.",
  steps: [
    {
      title: "Collect",
      body: "Gather relevant digital, open-source or field evidence.",
    },
    {
      title: "Correlate",
      body: "Connect entities, events and data points in context.",
    },
    {
      title: "Analyze and report",
      body: "Examine relationships, reconstruct activity and organize findings for investigative and legal review.",
    },
  ],
};

// TODO(content): deployment options, report types, training, support and pricing questions
// need facts from the company (design.md section 12, items 5). Add them here once supplied.
export const faqs = {
  eyebrow: "05 / Questions",
  title: "Questions teams ask before a demo.",
  items: [
    {
      q: "Who are the solutions for?",
      a: "Law enforcement agencies (police, forensic laboratories, government investigators and field units) and corporate security teams. Today STROTPRAGNA serves both audiences; the other three solutions are built for law enforcement.",
    },
    {
      q: "Which solution is right for my team?",
      a: "Each one covers a different part of an investigation. STROTPRAGNA handles open-source and deep web correlation, Dronlyzer handles drone data, Fingerprint Kit handles field biometric capture, and LEA Solutions covers custom intelligence and crypto tracking. If you are not sure, describe your challenge and we will help you choose.",
    },
    {
      q: "What happens when I request a demo?",
      a: "A focused conversation, not a generic pitch. You share the context of your team and challenge, we identify the right fit, and we explore a tailored demo around your use case.",
    },
    {
      q: "Can I send case details through this website?",
      a: "No. Please do not include case evidence, personal identifiers or sensitive operational details in any message to us.",
    },
    {
      q: "Does this site show real case data?",
      a: "No. Diagrams and examples are conceptual and labelled as illustrative. We do not publish real case data, client names or operational details.",
    },
  ],
};

export const cta = {
  eyebrow: "Start a conversation",
  title: "Bring clarity to your next investigation.",
  body: "Talk to our team about your evidence workflow, intelligence needs and the right solution for your organization.",
  primary: { label: "Request a Demo", href: "/contact/" },
  secondary: { label: "Or Contact Us", href: "/contact/" },
};
