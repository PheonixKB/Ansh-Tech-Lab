# 05 How it works (section 04)

Uses `00 Shared Tokens and Screen Sizes.md`. The reticle comes back here, in the **bottom-right corner**, and fades out in the next section.

## 1. Purpose and copy

| Element | Text |
| --- | --- |
| Eyebrow | 04 / How it works |
| Heading | A clear path through complex data. |
| Lead | A common investigative framework connects collection, context, analysis and reporting across our solutions. |
| Step 1 | **Collect.** Gather relevant digital, open-source or field evidence. |
| Step 2 | **Correlate.** Connect entities, events and data points in context. |
| Step 3 | **Analyze and report.** Examine relationships, reconstruct activity and organize findings for investigative and legal review. |

## 2. What changes by screen size

| | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Mode | Staged | Staged | Staged | Staged | Fallback |
| Steps layout | 3 columns | 3 columns | 3 columns | 3 columns, compact | 1 column |
| Reticle | Bottom-right corner | Same | Same | Same, smaller | None |
| Connector line | Horizontal | Horizontal | Horizontal | Horizontal | Vertical, on the left |

## 3. Layout and positions (staged)

At L (1440 × 900).

| Item | Position |
| --- | --- |
| Eyebrow | x = 170, 24 px under the header (y = 96) |
| Heading | x = 170, 16 px below the eyebrow, max 48 rem (768 px), 2 lines |
| Lead | x = 170, 24 px below the heading, max 42 rem (672 px). Right edge about 842 px |
| Steps row | Starts 72 px below the lead, x from 170 to 1270 (container 1100 px) |
| Reticle centre | (1440, 900), the bottom-right corner |

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Step card width | 345 | 345 | 345 | (width − 48 − 32) ÷ 3 ≈ 235 at 834 | 100% |
| Step card height | 240 | 220 | 220 | 220 | Auto |
| Gap | 32 | 32 | 24 | 16 | 16 |
| Padding | 28 | 28 | 24 | 18 | 20 |
| Row left edge | 370 | 170 | 24 | 24 | 16 |

The three cards are in one row on staged sizes. The ring passes **behind** the third card (and behind part of the second on XL). The cards are opaque, so the ring never touches text.

Row and lead stay at least 24 px apart vertically. The lead's right edge must be at least 100 px left of the ring's left end on the bottom edge (L: 842 vs 986).

## 4. Type and colour

| Item | Size | Colour |
| --- | --- | --- |
| Eyebrow | Eyebrow | `accent-text` |
| Heading | H2 | `primary` |
| Lead | Lead | `muted` |
| Step number "01" | Small, 600 | `secondary` (lit: `accent-text`) |
| Step title | Card title | `primary` |
| Step body | Body | `muted` |

Background: `page` (white). Step cards `alt` fill, 1 px `line` border, square, with a 72 × 2 px top rule in `line-strong` (lit: `accent`).

## 5. Background image (reticle)

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Centre | Bottom-right corner of the screen | Same | Same | Same | None |
| Scale | 2.0 | 2.0 | 2.0 | 1.4 | n/a |
| Opacity | 0.50 | 0.50 | 0.50 | 0.45 | n/a |
| Ring outer radius | 580 | 454 | 370 | 233 | n/a |

Arrival: travels from the Solution corner down the left edge and then along the bottom edge (36% of the travel on the first leg and 64% on the second), linear, no pause at the corner. At rest the centre is exactly on the corner.

## 6. Entry animation (scrubbed)

Travel from Solution: about 1.2 screens.

| Layer | Window | Motion |
| --- | --- | --- |
| Tone | First 83% | Grey → white |
| Reticle | Whole travel | Along the left and bottom edges to the corner |
| Eyebrow | 0.06 – 0.24 | Up 28 px, 0 → 1 |
| Heading words | 0.14 – 0.24 | Up 32 px |
| Lead | 0.24 – 0.38 | Up 24 px |
| Step cards | 0.36 – 0.56, stagger 0.02 | Up 40 px, 0 → 1 |

**During leg 2 of the reticle travel the heading and lead are still under opacity 0.3, so the ring does not cross readable text.**

## 7. Hold animation: steps light up

Over the hold (about 1 screen):

| Step | Starts at (hold timeline) | Time to finish |
| --- | --- | --- |
| 1 | 0.40 | 0.1 screen |
| 2 | 0.55 | 0.1 screen |
| 3 | 0.70 | 0.1 screen |

Lit state: number turns `accent-text`, the top rule turns `accent`, the card fill becomes `accent-10`. Lit steps stay lit. Reversing scroll unlights them in reverse order. A 2 px connector line behind the numbers, grey `line`, fills with `accent` as the steps light (fill width follows the same windows).

## 8. Exit animation

- Section leaves with the page after the hold. The content moves up and is clipped under the header.
- The reticle stays fixed in the corner and **starts fading** (see `06 Partners.md`): opacity 0.5 → 0, linear, from the end of the hold until the Partners heading reaches the header.
- Tone changes from white to grey over the first 83% of the boundary.

## 9. Hover, focus and states

- Step card hover (pointer): fill `accent-10`, rule `accent`, lift 2 px. Step cards are not links, so no focus ring.
- The connector line has no hover.

## 10. Reduced motion and no JavaScript

Fallback: eyebrow, heading, lead, then the three steps in one column, all lit, with a vertical line at the left connecting the numbers. No reticle.

## 11. Accessibility

- Steps are an ordered list (`ol`) with an `h3` in each `li`. Number shown as text "01" with `aria-hidden` (the list gives the order).
- The reticle and connector line are `aria-hidden`.

## 12. Checks

- No overlap between the ring and the lead, heading or eyebrow at any screen class.
- The ring is behind, not in front of, the cards.
- At hold the three steps are lit in order, and unlight in reverse order when scrolling up.