// TEXT_MOTION shared constants and helpers for home page text animations.
// All distances are in pixels, all progress values are 0-1 timeline shares.
// This file is the single source of truth for text motion parameters;
// sections reference these constants instead of hard-coding values.

// Reveal distances (how far elements rise from their initial in-place position)
// and exit distances (how far they rise during exit). These match the Hero/
// Proof reference behaviour exactly.

// Reveal distances (entry): how much each element type rises while fading in.
// These are the distances the element moves on top of its final positioned spot.
export const REVEAL = {
  // Eyebrow: rise 28 px, fade in, NOT masked (keeps in normal flow)
  eyebrow: 28,
  // Heading: rise 32 px, split into words/lines, each rises from behind mask
  heading: 32,
  // Lead and body paragraphs: rise 24 px, split into lines, each rises from behind mask
  lead: 24,
  // Links and small items: rise 24 px, fade in
  smallItem: 24,
  // Large blocks (buttons, cards, notes, steps, FAQ items): rise 40 px, fade in
  block: 40,
} as const

// Exit distances (disappear): every text element rises 32 px and fades to opacity 0.
// No mask, no clipping, no scale, no blur.
export const EXIT_RISE = 32

// Stagger values (progress share between each item of the same type)
export const STAGGER = {
  // Heading words (or lines if heading has >12 words): 0.008 per word/line
  heading: 0.008,
  // Lead/body lines: 0.04 per line
  line: 0.04,
  // Small items/links: 0.01 per item
  smallItem: 0.01,
  // Large blocks: 0.02 per block
  block: 0.02,
} as const

// Entry windows (progress of the section's pin/entry timeline)
// These are the windows within which each element type animates.
// Values are [start, end] progress within the entry timeline.
export const ENTRY_WINDOWS = {
  // Eyebrow: 0.06-0.24 (fade in, rise 28 px, not masked)
  eyebrow: [0.06, 0.24],
  // Heading words: 0.14-0.24, stagger 0.008 per word
  heading: [0.14, 0.24],
  // Lead/body lines: 0.24-0.38
  lead: [0.24, 0.38],
  // Small items/links: 0.36-0.51
  smallItem: [0.36, 0.51],
  // Large blocks: 0.36-0.56
  block: [0.36, 0.56],
} as const

// Exit windows (for pinned/belt sections): within the exit/lead-out phase,
// each element type animates over this progress range.
// These use the Hero ratios: eyebrow 0-0.28, heading words 0.11-0.78,
// lead 0.56-0.89, links and blocks 0.67-1.0 of the available exit range.
export const EXIT_WINDOWS = {
  // Eyebrow: 0-0.28 of exit range
  eyebrow: [0, 0.28],
  // Heading words: 0.11-0.78 of exit range
  heading: [0.11, 0.78],
  // Lead/body: 0.56-0.89 of exit range
  lead: [0.56, 0.89],
  // Small items/links: 0.67-1.0 of exit range
  smallItem: [0.67, 1.0],
  // Large blocks: 0.67-1.0 of exit range
  block: [0.67, 1.0],
} as const

// Section-specific entry windows that override the shared defaults.
// Sections keep their own spec windows but can reference these as fallbacks.
export const SECTION_WINDOWS = {
  // 01 Hero: fallback windows (spec says fallback S/Short uses fade-up)
  hero: {
    eyebrow: [0.12, 0.17],
    heading: [0.14, 0.26],
    lead: [0.22, 0.28],
    smallItem: [0.24, 0.30],
    block: [0.24, 0.30],
  },
  // 02 Proof: per-proof spec windows
  proof: {
    eyebrow: [0.30, 0.36],
    heading: [0.34, 0.46],
    lead: [0.54, 0.70],
    smallItem: [0.60, 0.66],  // note titles
    block: [0.64, 0.70],  // note boxes
  },
  // 03 Challenge: per-challenge spec windows
  challenge: {
    eyebrow: [0.35, 0.55],
    heading: [0.38, 0.70],
    lead: [0.50, 0.85],
    smallItem: [0.50, 1.0],  // card text when within one pitch
    block: [0.50, 1.0],  // full card reveal
  },
  // 04 Solution: right-aligned, eyebrow fixed at top-right
  solution: {
    eyebrow: [0.06, 0.24],  // fixed at top-right from first visible, rise 28 px
    heading: [0.14, 0.24],  // words rise 32 px, right-aligned
    lead: [0.24, 0.38],  // rise 24 px, right-aligned
    smallItem: [0.36, 0.51],
    block: [0.36, 0.56],
  },
  // 05 How it works: per-spec windows
  howItWorks: {
    eyebrow: [0.06, 0.24],
    heading: [0.14, 0.24],
    lead: [0.24, 0.38],
    smallItem: [0.36, 0.56],  // step cards
    block: [0.36, 0.56],
  },
  // 06 Partners: per-spec windows
  partners: {
    eyebrow: [0.06, 0.24],
    heading: [0.14, 0.24],
    smallItem: [0.36, 0.51],
    block: [0.36, 0.51],  // caption
  },
  // 07 Questions: per-spec windows
  questions: {
    eyebrow: [0.06, 0.24],
    heading: [0.14, 0.24],
    smallItem: [0.36, 0.51],  // items with divider
    block: [0.36, 0.51],
  },
  // 08 CTA: per-spec windows
  cta: {
    eyebrow: [0.06, 0.24],
    heading: [0.14, 0.24],
    smallItem: [0.24, 0.38],  // body + buttons
    block: [0.36, 0.56],
  },
} as const

// Flag: is staged mode active? (JS on, width >= 768, height >= 640, no reduced motion)
export const isStagedMode = (): boolean => {
  if (typeof window === "undefined") return false
  return (
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    window.innerWidth >= 768 &&
    window.innerHeight >= 640
  )
}

// Flag: is this the S/Short fallback size?
export const isFallbackSize = (): boolean => {
  if (typeof window === "undefined") return true
  return window.innerWidth < 768 || window.innerHeight < 640
}

// Fallback reveal distances for S/Short (one fade-up 24 px, 0.5 s, power2.out)
export const FALLBACK = {
  distance: 24,
  duration: 0.5,
  ease: "power2.out",
  stagger: 0.08,
  order: ["eyebrow", "heading", "lead", "smallItem", "block"] as const,
  // plays once, no exit, no masks
} as const