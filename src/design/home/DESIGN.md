---
version: alpha
name: Ansh Tech Labs, Home page
description: Design spec for the whole home page, section by section. Covers layout, card placement, every scroll animation, the transitions between sections, the travelling reticle, and the improved 3D partners section.
audience: [law-enforcement agencies, corporate security teams]
status: living document. Sections marked NEW are intended changes that are not in the code yet.
sections:
  - { order: 1, id: hero,         eyebrow: "Digital forensics, OSINT and cyber-intelligence", tone: page }
  - { order: 2, id: social-proof, eyebrow: "01 / Built on specialist experience",          tone: alt  }
  - { order: 3, id: problem,      eyebrow: "02 / The challenge",                            tone: page }
  - { order: 4, id: solution,     eyebrow: "03 / The solution",                             tone: alt  }
  - { order: 5, id: how-it-works, eyebrow: "04 / How it works",                             tone: page }
  - { order: 6, id: partners,     eyebrow: "05 / Contributors & partners",                  tone: alt  }
  - { order: 7, id: faq,          eyebrow: "06 / Questions",                                tone: page }
  - { order: 8, id: cta,          eyebrow: "Start a conversation",                          tone: alt  }
---

# Ansh Tech Labs, Home page design

## 1. Intent

The home page is the first impression for two buyers: investigators at law-enforcement agencies and security leads at companies. It has to feel **precise, calm and credible**, closer to Palantir or Recorded Future than to a flashy product launch.

The page is one continuous story told in the order of the landing structure:

1. **Hero:** what we do.
2. **Proof (01):** who built it.
3. **Challenge (02):** why digital evidence is hard.
4. **Solution (03):** the four tools.
5. **How it works (04):** the common method.
6. **Partners (05):** who stands with us.
7. **Questions (06):** what teams ask before a demo.
8. **CTA:** talk to us.

One visual thread ties the story together: a large blue **reticle** (radar target) that stays in view and moves to a new corner of the screen at each step. Motion is always tied to scrolling, never to a timer, except in the partners carousel.

Content rules that apply to every section (see `security.md`): no real case data, no client or agency names, no statistics or testimonials until an admin approves them in writing, illustrative visuals only.

## 2. Page map

| # | Section | Background | Pinned while scrolling | Reticle | Main content layout |
| --- | --- | --- | --- | --- | --- |
| 1 | Hero | page (white) | Yes, pin 1 | Right of centre, 620 px | Centred headline, promise, two buttons |
| 2 | Proof 01 | alt (grey) fades in | Yes, pin 1 | **Bottom-right corner**, 2.2× | Heading plus 3 notes placed on the ring |
| 3 | Challenge 02 | page | Yes, pin 1 | **Top-right corner**, 2.0× | Text left, 4 cards on a belt on the right |
| 4 | Solution 03 | alt | Yes, own pin | **Top-left corner**, 2.0× | 4 cards on a belt on the left, text block **right-aligned on the right** |
| 5 | How it works 04 | page | Yes, own pin | **Bottom-right corner, 2.0× (NEW)** | Heading and lead, then 3 numbered steps in a row |
| 6 | Partners 05 | alt | Yes, own pin | **Fades out (NEW)** | Heading and a full-width 3D carousel |
| 7 | Questions 06 | page | No pin required | None | Accordion list |
| 8 | CTA | alt (band) | No pin required | None | Headline, text, two buttons, then the dark footer |

"Pinned" means the section stays fixed on screen while the user keeps scrolling, and its content animates in place. A section is pinned only when its content fits the screen below the header.

## 3. Global systems

### 3.1 Look and feel

All tokens live in `design.md` (colours, spacing, type scale). Home-page specifics:

- **Fonts:** Chakra Petch for all home-page text and the navigation. JetBrains Mono is used elsewhere on the site.
- **Colour:** white page tone and light-grey alt tone alternate from section to section. The single accent is the blue `#449CF8`; use `accent-text` (`#1764C0`) for blue text and links. No gradients, no shadows on cards, square corners.
- **Layout container:** max 1100 px, 1 rem side padding (1.5 rem from 1024 px). In staged mode the Problem and Solution sections drop the container limit and use the full screen width, because their cards and text are placed relative to the screen corners.
- **Eyebrow:** small blue label such as "02 / The challenge", sentence case, always visible when its section is on screen.

### 3.2 Two modes

| Mode | When | What the visitor gets |
| --- | --- | --- |
| **Staged** (full design) | Width at least 768 px, height at least 640 px, and no reduced-motion preference | Everything in this document: pinned sections, travelling reticle, belts, 3D carousel |
| **Fallback** | Narrower or shorter screens, or reduced motion | No pins and no travelling reticle. Sections stack normally. Content appears with a short fade-up when it scrolls into view (or not at all with reduced motion). Cards become plain lists and grids. The partners section becomes a static grid |

Every staged animation must have a readable, complete fallback with the same content.

### 3.3 Scroll engine

- **ScrollSmoother** smooths wheel input (`smooth: 0.3`, `smoothTouch: false`, `normalizeScroll: true`). All visuals read the **smoothed** scroll position, so cards and the reticle never disagree.
- **Everything is a pure function of scroll position.** There are no timers and no "play once" tweens in the staged sections. Scrolling back up reverses every animation exactly, and jumping to any scroll position (anchor link, reload, keyboard) renders the right state.
- Animate **only `transform` and `opacity`**. Positions are snapped to whole device pixels so 1 px card borders stay crisp.
- **Units for scroll lengths are viewport heights.** A value of `0.5` means half a screen of scrolling, `1` means one full screen. Never write percentages or "vh" numbers in the constants (a step of `22` means 22 screens).
- Two fixed layers sit under the content: the **reticle layer** and the **tone layer** (page tone below, alt tone above, cross-faded by opacity as sections change).

### 3.4 Pace (how fast the cards move)

One config drives the Challenge and Solution carousels. All values are in viewport heights.

| Preset | `step` (scroll per card) | `intro` (Challenge, heading only) | `leadIn` (Solution) | `leadOut` (Solution) |
| --- | --- | --- | --- | --- |
| `brisk` | 0.14 | 0.30 | 0.20 | 0.15 |
| **`balanced` (default)** | 0.22 | 0.40 | 0.30 | 0.20 |
| `relaxed` | 0.35 | 0.60 | 0.45 | 0.30 |

- **Card speed ratio** = card pitch ÷ (`step` × viewport height). A smaller `step` makes the cards faster. Measure the real ratio in Playwright instead of trusting the table.
- In development only, `?pace=brisk|balanced|relaxed` switches the preset. Production ignores it.
- Rules: a linear scrub (`ease: "none"`), no rest period inside a step, no dead scroll before the first card or after the last, and no more than about 0.2 screens of hold after the last card leaves.
- These numbers are starting targets to tune by feel.

### 3.5 The reticle journey

One reticle graphic (the `TargetScope`) is drawn once at its largest size and only moved, scaled down and faded. Sizes come from CSS variables in `global.css`:

| Variable | Value | Meaning |
| --- | --- | --- |
| `--reticle-hero-size` | 620 px | Size in the hero |
| `--reticle-proof-scale` | 2.2 | Size at the proof corner (1364 px) |
| `--reticle-problem-scale` | 2.0 | Size from Challenge onward (1240 px) |
| `--reticle-ring-outer` | 290 (of a 600-unit drawing) | Where the outer ring sits |
| `--reticle-clearance` | 24 px | Gap kept between the ring and any card or text |

At scale 2.0 the outer ring's radius is about **31.5% of the screen width** (about 454 px at 1440 px wide). The reticle is a background: it sits behind all text and cards.

| Where | Centre of the reticle | Scale | Opacity (× natural) | What drives it |
| --- | --- | --- | --- | --- |
| Hero | Right of centre | 0.45 (of the 2.2 maximum) | 1 | Fixed until the hero text leaves |
| Proof | Bottom-right corner of the stage | 2.2 | 0.55 | Hero → proof scrub (progress 0.30–0.70 of pin 1) |
| Problem hand-off | Rises up the right edge to just under the header (top-right) | eases 2.2 → 2.0 | 0.55 → 0.5 | Scrubbed over the 1-screen hand-off |
| Challenge | Top-right corner, just under the header | 2.0 | 0.5 | Fixed through the intro and the whole carousel |
| Problem → Solution | Travels along the top edge from right to left | 2.0 | 0.5 | Scrubbed over the boundary travel |
| Solution | Top-left corner, just under the header | 2.0 | 0.5 | Fixed through the lead-in and the whole carousel |
| **Solution → How it works (NEW)** | **Leaves the top-left corner, travels down the left edge, then along the bottom edge to the bottom-right corner** | **2.0** | **0.5** | **Scrubbed over the boundary travel, same fade share as other boundaries** |
| **How it works (NEW)** | **Bottom-right corner of the screen (centre exactly on the corner)** | **2.0** | **0.5** | **Fixed through the section's hold** |
| **Partners (NEW)** | **Stays in place and fades out** | **2.0** | **0.5 → 0** | **Scrubbed from the end of the How it works hold until the Partners heading reaches the header** |
| FAQ and after | Gone | n/a | 0 | n/a |

Rules for the new How it works and Partners behaviour:

1. **Replace the old behaviour.** Today the reticle leaves upward with the page after the Solution pin and fades out before section 04. In the new design it is carried on to the bottom-right corner instead.
2. The two legs of the Solution → How it works travel are sized by distance: the down leg (viewport height) and the bottom leg (viewport width) share the travel in proportion, with no easing between them.
3. In the Partners section the reticle does **not** scroll away with the page. It stays at the bottom-right corner and only fades, so the 3D carousel is never crossed by a moving graphic. Once opacity reaches 0, the layer is hidden (`visibility: hidden`) to save paint, and it comes back when the visitor scrolls up.
4. In the How it works section the ring covers the lower-right part of the screen. Headings and lead text sit to its left. The three step cards have an opaque fill, so the ring may pass behind a card but never behind loose text. Check contrast and overlap at 1440×900 and 1840×1020.
5. Fallback mode shows no reticle after the hero.

## 4. Transitions between sections

Every boundary is a scrubbed, reversible travel. "Hold" means the section is pinned and its content is settled.

| Boundary | Length of scroll | What moves | Notes |
| --- | --- | --- | --- |
| **Hero → Proof** | Part of pin 1 (4.5 screens total with the hold) | Hero text fades up and out (progress 0.12–0.30, stagger 0.015). Reticle travels from the hero spot to the bottom-right corner and grows to 2.2× (0.30–0.70). Proof text and notes appear. Grey background fades in linearly (0.30–0.65) | Hold A (0–0.12) and Hold B (0.72–1.0) are flat |
| **Proof → Challenge** | 1 screen (`HANDOFF_VH`) | Proof content swipes up and out (0–45% of the hand-off). Challenge text swipes up into place (35–100%). Reticle rises up the right edge to the top-right corner. Grey fades back to the page tone. Challenge cards start to emerge through the right-hand gate (the second half of the hand-off) | One continuous timeline |
| **Challenge → Solution** | Travel from the end of pin 1 to the Solution hold | Challenge leaves with the stage. Reticle travels along the top edge right to left. Solution text reveals. Solution cards emerge through the **left** gate | Grey fades in using the standard fade share |
| **Solution → How it works (NEW)** | Travel from the end of the Solution pin to the How it works hold | Solution leaves the screen with the page. The reticle travels left edge → bottom edge to the bottom-right corner. Tone changes from alt to page | Replaces the old "reticle leaves and fades" |
| **How it works → Partners (NEW)** | From the end of the How it works hold to the Partners heading reaching the header | Page scrolls normally. The reticle fades from 0.5 to 0 while staying in the corner. Tone changes from page to alt | Partners reveal begins as the reticle fades |
| **Partners → Questions** | Normal scroll plus a short reveal | Tone changes from alt to page. FAQ items reveal | No pin required |
| **Questions → CTA** | Normal scroll | Tone changes from page to alt. CTA block reveals | Footer follows, dark |

**Fade share:** at every boundary the tone cross-fade runs over the first 35/42 (about 83%) of the boundary's travel, linear.

**Reveal pattern (used by Solution, How it works, Partners, FAQ and CTA):** one scrubbed timeline of length 1, in this order: eyebrow (0.06–0.24, fades and moves up 28 px), heading words (0.14–0.24, stagger 0.008, up 32 px), lead (0.24–0.38, up 24 px), large blocks (0.36–0.56, stagger 0.02, up 40 px), small items such as links (0.36–0.51, up 24 px), then a hold to 1. Entry is 0 → 0.5 before the pin and 0.5 → 0.72 in the first part of the pin. Reveals use opacity (never `visibility`), so elements stay focusable and a Tab press scrolls to a finished state.

## 5. Sections

### 5.1 Hero

- **Copy:** eyebrow "Digital forensics, OSINT and cyber-intelligence". Title "From complex digital data to actionable legal evidence". Promise "One framework runs through every solution: collect, correlate, analyze and report." Buttons: primary "Request a Demo", secondary "Explore Solutions".
- **Layout:** white background, headline centred in the area below the header. Primary button uses the accent fill with the ↗ arrow. The reticle sits to the right at 620 px.
- **Animation:** the page opens still (Hold A, 12% of pin 1). Then the text lifts and fades while the reticle starts its journey. A page refresh always starts here at scroll 0.
- **Fallback:** text and buttons only, reticle static and decorative.

### 5.2 Proof (01 / Built on specialist experience)

- **Copy:** title "Built by specialists in digital investigation." Three notes: "10+ years in cyber forensics", "Built for investigative workflows", "Law enforcement & corporate security".
- **Card placement:** the three notes (square corners, neutral fill, thin border) are placed on an **arc around the reticle's outer ring**. Each note steps along the arc by a per-card offset. Their closest edge keeps the 24 px clearance from the ring. The reticle centre is the bottom-right corner, so the notes sit to its upper-left, and the heading and eyebrow sit top-left (eyebrow 24 px below the header, aligned with the logo's left edge).
- **Animation:** background grey fades in as the reticle arrives. Notes arrive after the reticle (boxes at 0.54 with a 0.025 stagger), then each note's title and body lines reveal. Everything is complete by the end of the reticle travel (0.70). Hold B keeps it all still.
- **Hover:** note fill becomes `accent-10`, lifts slightly with an accent-tinted shadow. Disabled with reduced motion.

### 5.3 Challenge (02 / The challenge)

- **Copy:** title "Digital evidence rarely sits in one place." Lead "Investigators work across open sources, captured devices, field scenes and encrypted channels. Each one needs its own method before anything can be connected." Four cards from the solutions data: one pain point each.
- **Text placement:** eyebrow top, large heading just under it on the left, lead under the heading (max 60 ch), 3 rem of space below the lead. 1.5 rem top padding on mobile, 2 rem on desktop.
- **Card placement (the belt):** the four cards ride **one belt** around the reticle, which is centred on the top-right corner.
  - A card's **top-right corner** follows a path made of three parts. Slots on a circle of radius ring + 24 px around the corner (as many slots as fit, `S`, with a 1 rem bottom margin). Cards before the first slot continue up the circle and are clipped under the header. Cards waiting to enter are parked just outside the right edge, then rise diagonally from below-right into the last slot, always one card-gap clear of the card ahead.
  - Position is one number `u` (in card pitches) as a function of scroll: during the hand-off `u` goes from −S to 0 so the cards emerge in order; the intro hold keeps `u` at 0; each carousel step then advances `u` by 1.
  - Card text reveal depends only on the card's distance from its final slot: over the last pitch of travel, the title swipes up first, then the sentence lines.
- **Pace:** see 3.4. The pin length is hand-off + intro + `step` × card count, so the last card leaves exactly as the pin ends. No dead tail.
- **Fallback:** four cards as a normal vertical list under the text.

### 5.4 Solution (03 / The solution)

- **Copy:** eyebrow "03 / The solution". Heading "Specialized tools. One investigative purpose." Lead "Four solutions across collection, correlation and analysis, built for investigation teams." Links "For law enforcement ↗" and "For corporate security ↗". Cards: STROTPRAGNA, Dronlyzer, Fingerprint Kit, LEA Solutions, each with a number and category, the product name, a short blurb and "Explore solution ↗".
- **Layout:** the section mirrors Challenge. The reticle is at the **top-left corner**.
  - **Cards on the left:** the four cards ride a belt on the ring around the top-left corner and enter through the **left** edge gate, rising diagonally from below-left. The cards' right edge stays at or left of 66% of the screen width.
  - **Text block on the right, right-aligned:** one block with `text-align: right`, top to bottom: eyebrow, heading, lead, links. The block's right edge lines up with the header's right padding (1.5 rem from 1024 px). Its width is about 30% of the screen width, the heading wraps to three or four lines, and its left edge stays at least 24 px clear of the card column and of the reticle's ring. Nothing touches the screen edge.
  - The block stays vertically still while the section is pinned (centred below the header). Cards never cross it.
- **Animation:** the reveal pattern in section 4 (eyebrow, heading words, lead, links), while cards emerge through the left gate during the Challenge → Solution travel (`u` from −S to 0). Then a lead-in hold, then one step per card, then the lead-out hold.
- **Links:** real `<a>` elements, with hover and focus-visible states, clickable through the whole pin. The whole card is a link target.
- **Fallback:** heading block, then four cards in a list.

### 5.5 How it works (04 / How it works)

- **Copy:** title "A clear path through complex data." Lead "A common investigative framework connects collection, context, analysis and reporting across our solutions." Steps: 01 Collect ("Gather relevant digital, open-source or field evidence."), 02 Correlate ("Connect entities, events and data points in context."), 03 Analyze and report ("Examine relationships, reconstruct activity and organize findings for investigative and legal review.").
- **Layout:** white page tone. Eyebrow, heading (max 48 rem) and lead (max 42 rem) on the left. The three steps sit in a **three-column row** below (single column below 768 px) with 1.5 rem gaps.
  - Each step is a card with its number in blue, a title and a body. Cards have an opaque neutral fill so the reticle ring can pass behind them.
  - **Reticle (NEW):** centred on the bottom-right corner of the screen at 2.0×, 50% of natural opacity. The lead's right edge (about 842 px at 1440 px wide) stays well left of the ring's left edge on the bottom edge (about 986 px).
- **Animation:** the standard reveal pattern, then the steps **light up in order** across the hold: step 1 first, then 2, then 3. Lighting up means the number and a thin top rule turn accent blue and the card fill becomes `accent-10`. Each step starts lighting at 0.40, 0.55 and 0.70 of the hold timeline and stays lit. Scrolling up reverses it.
- **Optional connector (recommended):** a thin horizontal line behind the three numbers that fills with accent blue as the steps light up, so the three steps read as one path.
- **Fallback:** the three steps in a column, all lit.

### 5.6 Partners (05 / Contributors & partners), improved

- **Copy:** eyebrow "05 / Contributors & partners". Heading, in capitals, "Trusted contributors & partners". A short public caption under the heading: "Partners and contributors, not customers or deployments." The longer approval note in `data/home.ts` stays internal and is not shown on the page.
- **Content rules:** partner names appear only with written approval from the admins. A logo appears only when it is marked approved **and** the sanitized local file exists (metadata stripped, self-hosted). Otherwise the tile shows the name as text. No image is hotlinked. INTERPOL needs written permission in particular.
- **Layout:** alt background. Heading block left-aligned in the container. Below it, a **full-width carousel** (not limited to the container) with its focal point at the centre of the screen. The carousel's box is tall enough that nothing is clipped (card height × centre boost + 96 px), and horizontal overflow is clipped on the section only. Left and right edges fade out with a soft gradient. The reticle is fading out behind this section (see 3.5).

**Improved carousel spec (the "3D cylinder")**

Cards sit on the outside of a vertical cylinder seen from the front, so the row **bulges toward the viewer**.

| Setting | Desktop (768 px and up) | Notes |
| --- | --- | --- |
| Cylinder radius `R` | 0.46 × screen width | About 660 px at 1440 px |
| Perspective | 1.5 × `R`, origin 50% 50% | Set on the stage; the track uses `preserve-3d` |
| Visible arc | ±75° | Cards beyond this are hidden |
| Card size (face-on) | 240 × 120 px, gap 8 px | Logos use `object-fit: contain` with padding |
| Step between cards | `(card width + gap) ÷ R` radians | About 14 cards on the belt (the real partner set, repeated) |
| Position | `x = R·sin θ`, `z = R·(cos θ − 1)` | Centre card at depth 0, others recede |
| Scale | 1.0 at the centre to 0.7 at the edge, plus a 1.25× boost at the centre | Centre is about 1.8–2× the edge size |
| Opacity | 1.0 at the centre to 0.55 at the edge, never below 0.45 | No card vanishes edge-on |
| Rotation | Cards stay face-on (`rotateY` 0) | Logos stay readable. An optional tilt of at most 12° may be added only if legibility holds |
| Motion | Auto-rotates right to left at about 50–70 px per second at the centre | Time-based, identical at 60 Hz and 144 Hz |
| Loop | Endless belt; cards wrap only outside the visible arc | No pop-in |

On mobile (below 768 px, short screens, or reduced motion) the carousel is replaced by a **static grid** of the same tiles, all visible, with no rotation and no pin. A smaller-arc version (radius 0.6 × width, ±60°, 180 px cards) may be used above 600 px height.

**Improvements over today's carousel**

1. **Centre emphasis:** the centre card gets a thin accent outline and a soft shadow that grows as it nears the centre. Other cards have a plain thin border.
2. **Readable at every angle:** the smallest on-screen card is never below 70% of the face-on size, and logos are never filtered, blurred or greyed (no `filter` on moving elements, for performance).
3. **Entry animation (scrubbed):** as the section enters, the belt "unrolls": it starts rotated about 25° off centre with the cards at 0 opacity, and settles to centre by the end of the entry (progress 0.30–0.70). Once settled, the time-based auto-rotation takes over. Scrolling back up reverses the entry.
4. **Centre caption:** under the carousel, the name of the centre partner is shown in small capitals and updates as the belt turns. It is decorative, not a live region, so screen readers are not interrupted.
5. **Controls:** a "Pause rotation" button, which becomes "Play rotation", reachable by keyboard. The carousel also pauses on pointer hover, on keyboard focus inside the carousel, when the section is off screen, and when the tab is hidden.
6. **Accessibility:** a hidden but readable list holds each partner once, in data order. The repeated cards in the rotation set are `aria-hidden` and not focusable.
7. **Performance:** one ticker callback computes all positions from cached sizes (updated by a `ResizeObserver`). Only `transform` and `opacity` change. Target p95 frame time at most 20 ms under a 4× CPU throttle.
8. **Strict CSP:** no inline `style="..."` attributes in markup. Style changes are made from script on `element.style`.

### 5.7 Questions (06 / Questions)

- **Copy:** title "Questions teams ask before a demo." Five questions: who the solutions are for, which solution is right, what happens when you request a demo, whether you can send case details through the website (no), whether the site shows real case data (no).
- **Layout:** page tone. Eyebrow and heading on the left, with the accordion in a single column (max about 48 rem). Each item is a native `<details>` with a thin rule between items. Open items show the answer in body text.
- **Animation:** standard reveal. Opening or closing an item smoothly animates its height, then calls a scroll refresh so every later pin stays correct.
- **Fallback:** same accordion, no reveal.

### 5.8 CTA and footer

- **Copy:** eyebrow "Start a conversation". Title "Bring clarity to your next investigation." Body "Talk to our team about your evidence workflow, intelligence needs and the right solution for your organization." Buttons "Request a Demo" (primary) and "Or Contact Us" (secondary).
- **Layout:** alt band, text left and buttons right on desktop, stacked on mobile. Use `muted` (never `faint`) text on the band. The dark footer follows (4 columns).
- **Animation:** the heading sits inside the CTA's single large block, which carries the reveal.

## 6. Card placement summary

| Section | Cards | Where | Moves how |
| --- | --- | --- | --- |
| Proof | 3 notes | On an arc around the ring, upper-left of the bottom-right corner | Arrive after the reticle, then lines reveal |
| Challenge | 4 cards | Right side, on a belt around the top-right corner, entering at the right gate | Carousel steps, one pitch per step, text reveal near the slot |
| Solution | 4 cards | Left side, on a belt around the top-left corner, entering at the left gate, right edge at most 66% of width | Same belt, mirrored |
| How it works | 3 steps | One row of three, below the heading | Light up in order |
| Partners | 4–5 partners repeated to about 14 | Full-width cylinder, centre of the screen | Time-based rotation, centre largest |
| Questions | 5 items | Single accordion column | Height animation |
| CTA | 1 band | Full width | Single reveal |

## 7. Accessibility and quality bars

- **Reduced motion and small screens** get the fallback mode, with all content visible and no pins.
- **Keyboard:** Tab order follows reading order. A focused element inside a pending reveal is brought into view and finished. Focus outlines are always visible. The partners pause button and every link are reachable.
- **Contrast:** body text at least 4.5:1 on its background, including where the reticle passes behind a section.
- **Performance:** at least 26 of 30 frames change per second in a screen recording, and p95 frame time at most 20 ms under a 4× CPU throttle, in the Challenge carousel, the Problem → Solution hand-off, the Solution → How it works travel and the Partners carousel.
- **Security:** no inline style attributes (strict CSP), no external requests, no secrets, no real data. Logos are local files only.

## 8. Do's and Don'ts

- **Do** drive every staged animation from scroll position only, so it reverses perfectly.
- **Do** keep the reticle behind everything and 24 px clear of loose text and cards.
- **Do** write scroll lengths as viewport-height multiples.
- **Do** keep the eyebrow style identical in every section.
- **Don't** animate anything except `transform` and `opacity`.
- **Don't** add statistics, testimonials, customer names or logos without written approval.
- **Don't** put `filter`, `backdrop-filter` or large masks on anything that moves over the reticle.
- **Don't** let any card or text block touch the edge of the screen.
- **Don't** change the reticle's size or route without updating the table in 3.5.

## 9. Open items

1. **Reticle in How it works and Partners** is specified here but not built. The current code fades it out after the Solution pin.
2. **Pace constants:** the Challenge and Solution step constants in the latest commit are set to 22 where the code expects viewport-height multiples, which makes the page about 227 screens tall. Replace them with the presets in 3.4.
3. **Partners rotation:** the committed carousel keeps cards face-on. An optional small tilt is described but off by default.
4. **Partner approvals:** every name and logo needs written approval from the admins (Harsh Panchal and Jay Makwana) before launch.
5. **Content still to be supplied:** deployment options, report types, training, support and pricing answers for the questions section.
