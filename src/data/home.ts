import { solutions } from "./solutions";

/*
  Home page content, in the order the sections appear on the page.
  Section order follows the landing structure:
    Hero > Social proof > Problem > Solution / value > How it works >
    Partners & contributors > FAQs > CTA
  Eyebrow numbers: proof 01, problem 02, solution 03, how it works 04,
  partners 05, FAQ 06.
  Every line here is taken from design.md, idea.md or solutions.ts. Nothing is invented.
  Do not add statistics, testimonials, logos or certifications until the admins approve them
  (AGENTS.md hard rule 2).
*/

export const hero = {
  eyebrow: "Digital forensics, OSINT and cyber-intelligence",
  title: "From complex digital data to actionable legal evidence",
  promise:
    "One framework runs through every solution: collect, correlate, analyze and report.",
  primary: { label: "Request a Demo", href: "/#contact" },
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
      body: hero.promise,
    },
    {
      label: "Law enforcement & corporate security",
      body: "Police, forensic laboratories, government investigators and corporate security teams.",
    },
  ],
};

// TODO(content): DRAFT copy pending admin approval. Do not merge to main
// until the admins approve this wording (AGENTS.md hard rule 2).
export const problem = {
  eyebrow: "02 / The challenge",
  title: "Digital evidence rarely sits in one place.",
  lead: "Investigators work across open sources, captured devices, field scenes and encrypted channels. Each one needs its own method before anything can be connected.",
  // One pain point per solution, read straight from solutions.ts so the two never drift apart.
  points: solutions.map((s) => ({
    label: s.challenge.title,
    text: s.challenge.body,
    href: `/solutions/${s.slug}/`,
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

// TODO(content): DRAFT pending admin approval. The partner names and any
// logos need written approval from Harsh Panchal and Jay Makwana (see
// data/partners.ts and security.md section 6.6 / section 12 item 4).
// No lead paragraph exists on the live page; this safety note states the
// approval rule only and carries no claims about the partners.
export const partners = {
  eyebrow: "05 / Contributors & partners",
  title: "Trusted contributors & partners",
  lead: "Partners and contributors, not customers or deployments. Names appear with written permission; logos only where an admin has approved them in writing and the sanitized file is local.",
};

// TODO(content): deployment options, report types, training, support and pricing questions
// need facts from the company (design.md section 12, items 5). Add them here once supplied.
// TODO(content): deployment options, report types, training, support and pricing questions
// need facts from the company (design.md section 12, items 5). Add them here once supplied.
// TODO(content): DRAFT pending admin approval. Only the two audiences already named in solutions.ts.
export const industries = {
  eyebrow: "06 / Who we build for",
  title: "Built for the teams that carry the case",
  items: [
    {
      audience: "law-enforcement" as const,
      title: "Law enforcement",
      body: "Police, forensic laboratories, government investigators and field units.",
    },
    {
      audience: "corporate-security" as const,
      title: "Corporate security",
      body: "Security teams investigating open-source and deep web signals.",
    },
  ],
};

export const faqs = {
  eyebrow: "10 / Questions",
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
  primary: { label: "Request a Demo", href: "/#contact" },
  secondary: { label: "Or Contact Us", href: "/#contact" },
};
