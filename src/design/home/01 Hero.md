# 01 Hero

Uses `00 Shared Tokens and Screen Sizes.md`. First screen of the site; the visitor sees it finished, with no loading animation.

## 1. Purpose and copy

Say what the company does in one look, then invite a demo.

| Element | Text |
| --- | --- |
| Eyebrow | Digital forensics, OSINT and cyber-intelligence |
| Title | From complex digital data to actionable legal evidence |
| Promise | One framework runs through every solution: collect, correlate, analyze and report. |
| Primary button | Request a Demo ↗ (goes to the contact page) |
| Secondary button | Explore Solutions (goes to the solutions page) |

## 2. What changes by screen size

| | XL | L | M | T | S | Short |
| --- | --- | --- | --- | --- | --- | --- |
| Mode | Staged | Staged | Staged | Staged | Fallback | Fallback |
| Reticle | Moves (see section 5) | Moves | Moves | Moves | Static, small | Static, small |
| Pin | Yes | Yes | Yes | Yes | No | No |
| Hero height | 100% of screen | 100% | 100% | 100% | Auto (min 560 px) | Auto (min 480 px) |

## 3. Layout and positions

The hero fills the screen under the header. Text is **centred** horizontally in a column, and the whole text group is centred vertically in the space under the header, shifted up by 4% of the screen height so it sits optically at centre.

| Item | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Text column max width | 980 | 880 | 780 | 640 | 100% (343 at 390) |
| Eyebrow top margin | 0 (group is centred) | | | | 0 |
| Eyebrow to title | 24 | 24 | 20 | 20 | 16 |
| Title to promise | 28 | 28 | 24 | 24 | 20 |
| Promise to buttons | 40 | 40 | 36 | 32 | 28 |
| Buttons gap | 16 | 16 | 16 | 16 | 12 |
| Buttons layout | Row | Row | Row | Row | Column, full width, 12 px gap |

- Title wraps to 2 lines on XL, L and M, 3 lines on T and S. Max 18 ch per line, centred text.
- Promise max 56 ch, centred, 2 lines on L and above, 3 on S.
- Text alignment is centre on every size. Nothing is left aligned in the hero.
- Safe areas on phones: 16 px side padding plus the device inset.

## 4. Type and colour

Sizes from the shared scale: title = Display, promise = Lead, eyebrow = Eyebrow.

| Item | Colour | Weight |
| --- | --- | --- |
| Eyebrow | `accent-text` | 600, uppercase, 0.08em |
| Title | `primary` | 600 |
| Promise | `muted` | 400 |
| Primary button | `accent` fill, `primary` text | 600 |
| Secondary button | 1 px `primary` border, `primary` text | 600 |

Background: `page` (white). The tone layer is at page tone. No other decoration.

## 5. Background image (reticle)

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Behaviour | Moves (see section 5) | Same | Same | Same | Static |
| Centre | 70% of width, 52% of height under the header | Same | Same | 74% of width, 52% | 78% of width, 62% of screen height |
| Ring outer radius | About 21% of the Proof size (see below) | | | | 120 px |
| Opacity | 1.0 | 1.0 | 1.0 | 1.0 | 0.22 |
| Layer | Behind text | | | | Behind text |

- In staged mode the hero reticle graphic is **620 px** across on XL and L, 540 px on M, 440 px on T. That is **0.45** of its largest size.
- It sits right of centre, vertically centred. The text column sits on top of it. The title may overlap the reticle's left part. Text must keep 4.5:1 contrast over the ring, so the ring's strokes are thin (1.5 px) and no filled areas exist behind text.
- On S and Short the reticle is a static decorative image, 240 px across, centred at the bottom-right of the hero text group, opacity 0.22, no movement, hidden from screen readers.

## 6. Entry animation (page load)

There is none in staged mode. The hero is complete at load, so there is no layout shift and no content flash. The only load-time motion is a 0.2 s fade of the header from opacity 0 to 1 when fonts are ready (skipped with reduced motion).

Fallback (S, Short): the hero text fades up once, 0.5 s, stagger 0.08 s in this order: eyebrow, title, promise, buttons.

## 7. Scroll behaviour

Staged only. The hero is the first part of pin 1, shared with Proof and Challenge.

| Phase | Scroll (screens, balanced) | What happens |
| --- | --- | --- |
| Hold A | 0 to 0.54 | Everything still |
| Text exit | 0.54 to 1.35 | See section 8 |
| Reticle travel | 1.35 to 3.15 | Reticle grows and moves to Proof corner (see `02 Proof.md`) |
| **Proof hold B** | **3.15 to 3.95** | **Nothing moves (shortened from 1.35 screens)** |
| Proof → Challenge hand-off | 3.95 to 4.95 | All Proof content leaves 120 px over 0.45 screens linear |
| Challenge intro hold | 4.95 to 5.35 | Heading and lead in place |
| Challenge carousel | 5.35 to 6.23 | 4 steps of 0.22 screens each, linear |

## 8. Exit animation (scrubbed, reversible)

Progress is of pin 1 (4.5 screens), linear. Each element moves **up 32 px** and fades to opacity 0.

| Element | Window | Stagger |
| --- | --- | --- |
| Eyebrow | 0.12 – 0.17 | none |
| Title words | 0.14 – 0.26 | 0.015 per word |
| Promise | 0.22 – 0.28 | none |
| Buttons | 0.24 – 0.30 | 0.01 between buttons |

After the exit the hero's content has `pointer-events: none` and is removed from the tab order while hidden. Returning scroll restores both.

**Important:** The Proof hold B is now 0.8 screens (3.15 to 3.95). The Proof→Challenge hand-off starts at 3.95 screens, where all Proof content (eyebrow, title, notes) moves up 120 px and fades to 0 over the first 45% of the hand-off (progress 0.00–0.45 of the hand-off timeline). The grey background fades out over the first 72% (progress 0.00–0.72).

## 9. Hover, focus and states

- Primary button hover: fill `#2F86E8`, arrow moves 3 px up and right, 0.15 s.
- Secondary button hover: fills `primary`, text white, 0.15 s.
- Focus: 2 px `accent-text` outline, 2 px offset.
- No parallax on mouse move. No cursor effects.

## 10. Reduced motion and no JavaScript

- Reduced motion: no pin, no exit, no fade-up. The hero is a normal block with the static small reticle.
- No JavaScript: same as reduced motion.

## 11. Accessibility

- One `h1` on the page, the title. The eyebrow is a `p`.
- The reticle is `aria-hidden="true"` and has no alt text.
- Buttons are real links with clear text. The arrow is `aria-hidden`.

## 12. Checks

- At L, the hero is fully readable at scroll 0 and nothing animates until the visitor scrolls.
- The title never overlaps the header, even on Short screens in fallback.
- A reload at any scroll position shows the hero correctly at 0 and the correct state elsewhere.
- **Proof hold B is 0.8 screens (3.15–3.95).** No section between Hero and Challenge is free of text/cards/notes for more than 0.15 screens except the deliberate Hero hold.