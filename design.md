---
version: alpha
name: Ansh Tech Labs
description: Static marketing site for law-enforcement and corporate security tools; IVPN-style light theme, Chakra Petch on the home page and navigation, JetBrains Mono elsewhere, square corners, one accent.
colors:
  primary: "#000000"
  secondary: "#6B6B72"
  tertiary: "#449CF8"
  neutral: "#FFFFFF"
  on-primary: "#FFFFFF"
  on-tertiary: "#222226"
  accent: "#449CF8"
  accent-hover: "#5BA8F8"
  accent-text: "#1764C0"
  accent-dim: "#BDDFFC"
  accent-10: "#E8F1FD"
  accent-20: "#DCE7F2"
  alt: "#F2F2F2"
  band: "#F2F2F2"
  faint: "#6B6B72"
  faint-on-band: "#222226"
  footer: "#222226"
  footer-text: "#C8C8CC"
  line: "#E3E3E3"
  line-strong: "#D7D7D8"
  heading: "#000000"
  text: "#222226"
  muted: "#3F3F44"
  on-accent: "#222226"
typography:
  home-page:
    fontFamily: "Chakra Petch"
  navigation:
    fontFamily: "Chakra Petch"
  h1:
    fontFamily: "JetBrains Mono Variable"
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  home-hero-h1:
    fontFamily: "Chakra Petch"
    fontSize: 3rem
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  h2:
    fontFamily: "JetBrains Mono Variable"
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.2
  body-md:
    fontFamily: "JetBrains Mono Variable"
    fontSize: 1rem
    lineHeight: 1.8
  label-caps:
    fontFamily: "JetBrains Mono Variable"
    fontSize: 0.8125rem
    fontWeight: 500
    letterSpacing: "0.08em"
  tag:
    fontFamily: "JetBrains Mono Variable"
    fontSize: 0.75rem
    fontWeight: 400
rounded:
  sm: 4px
  md: 8px
  lg: 16px
  xl: 0
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
components:
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    rounded: "{rounded.sm}"
    padding: 12px
    fontWeight: 700
  button-primary-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  secondary-button:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 12px
    borderWidth: 1px
    borderColor: "{colors.line}"
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 24px
  cta-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.muted}"
---

## Overview

Static marketing site for Ansh Tech Labs, built with Astro + Tailwind CSS + GSAP and hosted on GitHub Pages. Targets two audiences: law-enforcement agencies and corporate security teams. Every page ends with a "Request a Demo" action. The visual language is plain and technical — JetBrains Mono for body text and Chakra Petch for the home-page H1, square corners, no cards or shadows, thin rules, numbered eyebrows (`01 / Who we serve`). One accent (IVPN-style sky blue) marks actions and key labels only, on a white and grey page with a dark footer. Light theme only. No invented stats, testimonials, logos or certifications. Motion supports meaning: animate to explain flow (lines connecting, pipeline lighting up), never to decorate. Respects reduced-motion.

## Colors

- **Primary (#000000):** Core text, headlines, high-emphasis surfaces.
- **Secondary (#6B6B72):** Supporting text, borders, metadata.
- **Tertiary (#449CF8):** Interaction driver — buttons, links, selected states. Use sparingly to preserve its signal. Fills: `--color-accent`, `--color-accent-hover`, `--color-accent-text`, `--color-accent-dim`, `--color-accent-10`, `--color-accent-20`.
- **Neutral (#FFFFFF):** Page background and surface fills.
- **On-primary (#FFFFFF):** Text on primary surfaces.
- **On-tertiary (#222226):** Text on tertiary fills.
- **Alt (#F2F2F2):** Alternate bands, secondary button, tags, CTA band.
- **Band (#F2F2F2):** CTA band background — use `muted`, never `faint`, on this band.
- **Faint (#6B6B72):** Small labels. Never use `faint` on the CTA band; use `muted` instead.
- **Footer (#222226):** Dark footer background.
- **Footer-text (#C8C8CC):** Text on footer.
- **Line (#E3E3E3):** 1px rule color.
- **Line-strong (#D7D7D8):** Strong rule color.
- **Heading (#000000):** Headline and core text.
- **Text (#222226):** Body copy.
- **Muted (#3F3F44):** Body copy minimum. 4.5:1 contrast minimum.
- **On-accent (#222226):** Text on the blue fill. White (`#222226` on `#449CF8`) is 5.6:1; white on `#449CF8` hover is 6.3:1.

## Typography

JetBrains Mono Variable for body text, labels and standard headings; Chakra Petch Regular for all home-page content and the navigation bar. Both are self-hosted through Fontsource. Weight and size carry hierarchy. Tight letter-spacing on display sizes; default tracking on body. Home hero display headline: `clamp(2rem, 4.5vw, 3.25rem)`, weight 400, tracking `-0.02em`. The specialist-experience section contains the home page's sole semantic H1, centered at its top. Standard H1: JetBrains Mono Variable, weight 700. Section (H2): `clamp(1.5rem, 3vw, 2rem)`, weight 700. Body: 0.9375rem / 1.8, weight 400, `text-muted`, max width ~65ch. Eyebrow / label: 0.8125rem, weight 500, sentence case, `text-accent-text`. Tag: 0.75rem minimum, weight 400, grey `alt` fill, no border, square.

## Layout

- Container: max 1100px, `px-4 lg:px-6`.
- Section spacing: `py-16 md:py-20`. Alternate `bg-page` and `bg-alt` bands. Hero is plain white.
- Home sections: each fills at least the viewport height below the sticky navigation; content remains centered vertically and sections can grow if their content needs more room. The hero keeps its own title, promise, and bottom-anchored actions layout.
- Home scroll motion: fade the hero text while scrolling away, blend its background into the following `bg-alt` section, and reveal that section's content upward. Use scroll-scrubbed transforms and opacity; disable motion for reduced-motion preferences.
- Carry the single hero reticle (one fixed layer, `TargetScope`) through the staged scroll: hero right-centre, then Social Proof bottom-right corner, then Problem top-right corner just under the header, then Solution / Value top-left corner just under the header. Between Problem and Solution the centre travels along the top edge under the header (right to left), scrubbed 1:1 with scroll and fully reversible. It is hidden (fade over 40% of a viewport of scrolling, then `visibility: hidden`) before How It Works. Scale eases from visual 2.2x at the proof hold to 2.0x from the problem hold onward; opacity eases from 0.55x to 0.5x of its natural value over the proof-to-problem travel and stays there until the final fade. Keep it decorative behind content (`pointer-events: none`, `aria-hidden`), and reduce its size and opacity on mobile (fallback: reticle only in the hero, unstaged).
- The specialist-experience section keeps its eyebrow in the top-left corner of the proof stage, 24px below the header's bottom edge and aligned with the header logo's left edge (the `container-site` padding token: 1rem, 1.5rem at 1024px and up). It places its centered H1 slightly above the midpoint between the eyebrow and the note tops, and centers the three notes vertically within the band. Unstaged (mobile, short screens, reduced motion, no JS) the eyebrow stays in normal flow above the H1, left-aligned with the container content edge.
- The challenge section uses 1.5rem top padding on mobile and 2rem at desktop widths. It places its eyebrow at the top, the larger heading just below it, and its explanatory paragraph below the heading. Leave 3rem between the paragraph and the four-note rectangular stack. Notes use native sticky positioning and increasing stacking order, so scrolling down reveals them in sequence, scrolling up reverses the sequence, and the final note releases into the next section. Reduced-motion mode presents the notes as a normal list. Each narrower note has a larger, centered product link at the top, linking to its Ansh Tech Labs solution page. Staged scroll (desktop): the four notes ride the reticle ring as a carousel — each note's top-right corner sits on the circle of radius ring + 24px around the reticle centre (top-right corner under the header), slots pitched by note height + stack gap, and whole visible slots S fit between the first slot's rest top and a bottom limit 16px above the viewport bottom. Rest gap: the first slot sits 1rem (`--challenge-rest-gap`) below the clip top (the header's bottom edge at wide widths, the lead's bottom at narrow widths), while the clip itself stays exactly at that clip top so exiting notes still disappear at the section's top edge. The clip box extends to the viewport's left edge and clips only at the top and right (viewport edge), so no note side is ever flush with a clip boundary; card transforms and the column offset are snapped to whole device pixels so the 1px borders stay crisp. Where a slot's corner depth exceeds the circle radius (narrow widths, lower slots), the note clamps at the right viewport edge instead of leaving the circle. A slot counts as visible (S) when its bottom edge ends at least 16px above the viewport bottom (the last slot needs no trailing stack gap). Entry and exit ride one belt path driven by a single parameter u (in pitches): each note's belt index is i = note index − u, and its top-right corner follows one fixed path — the reticle circle (radius + 24px) for i up to the last slot, continuing up the circle and out under the clip top for i < 0; from the last slot through a right-edge gate segment to a staging point just outside the right edge (top-right corner at viewport width + card width, one card height below the last slot's top, so the entering note's top starts level with the last slot's bottom and rises diagonally clear of the note ahead — vertical clearance (1−f)·(pitch − card height) ≥ 0, so boxes never overlap at any width); notes beyond the gate wait parked fully outside the right edge. u is a pure function of scroll: during the hand-off (problem-in phase progress 0.36→0.72) u goes −S → 0 so notes emerge through the gate as a train in data order, arriving opaque with no per-card fade or delay; at the hold u = 0; each carousel step takes u from k−1 to k over 0.8 viewport heights (20% rest, 60% move, 20% rest, sine-in-out), the entering note showing at the right edge within the first 2% of the move. Note title and sentence reveal as a function of the same belt offset, swiping up over the last pitch of travel to the note's final slot. Scrolling back reverses every position exactly along the same path. Copy: the heading, lead and the four notes' pain-point title/text (from `solutions[].challenge`, one per solution in data order) are DRAFT pending admin approval (`TODO(content)` markers in `src/data/home.ts` and `src/data/solutions.ts`); do not merge to main until approved. The notes name the challenge, not the product.
- "Cards" are plain blocks: no border, fill or radius. A 4.5rem `line-strong` rule sits above and turns `accent` on hover; the H3 turns `accent-text`. Class: `.card`.
- Exception: the three specialist-experience notes use square corners, a neutral fill and thin border. Hover changes the fill to `accent-10`, raises the note and adds an accent-tinted shadow; reduced-motion preferences disable the raise.
- Buttons: square, bold, min height 44px. Primary `bg-accent text-on-accent`; the home hero and navigation primary CTAs use the same fill and text colors. Secondary `bg-alt text-accent-text`.
- Footer: `bg-footer`, light text, white on hover.
- Breakpoints: Tailwind defaults (`sm 640`, `md 768`, `lg 1024`, `xl 1280`). Design mobile first.
- Grids: 4-up collapse to 2-up at `md`, 1-up below. 2-up audience blocks stack below `md`.

## Components

`button-primary` is the only high-emphasis action per screen. Primary: `bg-accent text-on-accent font-bold px-7 py-3.5`, trailing ↗ icon. Secondary: 1px `line` border, `text-text`, hover rule `accent`. Link: `accent-text` with arrow. Min height 44px.

`card` is the default surface for grouped content. No shadow by default. Background `{colors.neutral}`, text `{colors.primary}`, rounded `{rounded.md}`, padding 24px. The specialist-experience notes are the section-specific bordered, square-cornered hover variant described above.

`cta-band` is `bg-band` with text left, primary button right. Body text uses `text-muted` (not `faint`).

Home sections in page order (see `src/pages/index.astro`): hero, social-proof (01), problem (02), solution (03), how-it-works (04), **partners & contributors (05)**, faq (06), cta. The partners section (`src/components/home/Partners.astro`, data `src/data/partners.ts`) is a horizontal marquee: one semantic list (`ul`/`li`, one per visible partner, INTERPOL hidden until enabled), a visual track duplicated for a seamless linear loop, an outward "fisheye" per-card scale from the viewport centre, and a Pause/Play control (WCAG 2.2.2). It is a pinned hold when it fits and a static responsive grid fallback (2-up <768px, 4-up wide) for reduced motion / no JS / short screens. Tiles show an approved, locally-present logo (`public/partners/`, metadata-stripped) or the name as text; no hotlinked or copied images. Backgrounds alternate: how-it-works page, partners alt, faq page, cta alt.

## Do's and Don'ts

- **Do** use token references (`{colors.primary}`) instead of literal hex in component definitions.
- **Don't** introduce colors outside the palette — extend the palette first.
- **Don't** nest component variants. `button-primary-hover` is a sibling, not a child.
- **Do** use `muted`, never `faint`, on the CTA band.
- **Don't** use white text on the accent fill — it fails contrast (2.85:1); use `accent-text` instead.
