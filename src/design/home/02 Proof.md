# 02 Proof (section 01, "Built on specialist experience")

Uses `00 Shared Tokens and Screen Sizes.md`. The visitor learns who built the tools. No statistics, client names or testimonials unless an admin approves them in writing.

## 1. Purpose and copy

| Element | Text |
| --- | --- |
| Eyebrow | 01 / Built on specialist experience |
| Title | Built by specialists in digital investigation. |
| Note 1 | **10+ years in cyber forensics.** (body line is the approved supporting sentence from `data/home.ts`) |
| Note 2 | **Built for investigative workflows.** |
| Note 3 | **Law enforcement & corporate security.** |

## 2. What changes by screen size

| | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Mode | Staged | Staged | Staged | Staged | Fallback |
| Notes | On an arc around the reticle | Same | Same | 3 stacked notes on the left, no arc | Vertical list |
| Reticle | Bottom-right corner | Same | Same | Same, smaller | None |

## 3. Layout and positions (staged)

The stage is the full screen under the header. Content is placed in screen coordinates (L at 1440 × 900).

| Item | Position |
| --- | --- |
| Eyebrow | Left edge at the container left edge (container left: 170 px on L, 370 px on XL), 24 px below the header (y ≈ 96) |
| Title | Same left edge, 16 px below the eyebrow, max 14 ch per line (about 540 px on L), 3 lines |
| Notes | 3 boxes on an arc around the reticle (see section 5) |
| Reticle centre | The screen's bottom-right corner (1440, 900) |

Left edge by class: XL 370, L 170, M 24 + (width − 1100) / 2 if positive else 24, T 24.

## 4. Type and colour

| Item | Size | Colour |
| --- | --- | --- |
| Eyebrow | Eyebrow | `accent-text` |
| Title | H2 scale | `primary` |
| Note title | Card title scale | `primary` |
| Note body | Body scale | `muted` |

Background: `alt` (`#F2F2F2`). Notes are the same grey, so they are told apart by a 1 px `line-strong`-at-20% border (`#D0D0D2`) and a 4.5 rem rule on top (see below), not by fill.

## 5. Cards (the notes) and placement

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Size (w × h) | 320 × 130 | 280 × 120 | 250 × 116 | 300 × 104 | 100% × auto |
| Corners | Square | | | | |
| Padding | 20 | 20 | 18 | 16 | 16 |
| Border | 1 px `#D0D0D2` | | | | |
| Top rule | 72 px × 2 px `line-strong` in the top-left, inside the padding | | | | |

**Arc placement (XL, L, M).** The ring's outer radius is 31.5% of the width at scale 2.2, or about 499 px on L. Each note's **nearest corner** sits on a circle of radius ring + 24 px (523 px on L) centred on the screen's bottom-right corner. Notes are spaced along the circle by 130 px of arc length. Angles are measured from the screen's left edge going up:

| Note | Angle on circle (L) | Top-left corner (x, y) approx |
| --- | --- | --- |
| 1 | 62° | (860, 205) |
| 2 | 46° | (735, 285) |
| 3 | 30° | (620, 395) |

Notes never overlap each other (minimum 16 px between) or the title (minimum 40 px). The note text is left aligned inside each box.

**Tablet (T):** the reticle is smaller (ring 233 px), so an arc does not fit. The 3 notes stack in a column on the left, x = 24, starting 48 px under the title, 16 px apart. The reticle sits behind the lower-right and the notes leave it 16 px clear.

**S:** notes are stacked full width, 16 px apart, below the title.

## 6. Background image (reticle)

| Property | Value |
| --- | --- |
| Position | Centre on the bottom-right corner of the screen |
| Scale | 2.2 (graphic 1364 px) on XL, L, M. 1.6 on T |
| Opacity | 0.55 |
| Layering | Behind notes and text |
| Arrival | Grows and moves from the hero spot (see `01 Hero.md`), 1.35 to 3.15 screens |

Ring outer radius on arrival: XL 580 px, L 499 px, M about 400 px, T 233 px. About a quarter of the ring is visible, in the lower-right quadrant.

## 7. Entry animation (scrubbed, pin 1 progress, 4.5 screens)

| Element | Window | Motion |
| --- | --- | --- |
| Grey background | 0.30 – 0.65 | Opacity 0 → 1 |
| Reticle | 0.30 – 0.70 | Moves, grows, fades from 1.0 to 0.55 |
| Eyebrow | 0.30 – 0.36 | Up from 24 px, 0 → 1 |
| Title lines | 0.34 – 0.46, stagger 0.015 per line | Up from 24 px, 0 → 1 |
| Note boxes | 0.54 + 0.025 × i | Fade in and move 20 px along the arc, outward to inward |
| Note title | 0.60 – 0.66 | Swipe up from behind a mask, 100% → 0% |
| Note body lines | 0.64 – 0.70 | Swipe up, stagger 0.01 per line |
| **Hold B** | **3.15 – 3.95** | **Nothing moves (shortened from 3.15–4.5)** |

Nominal reveal time at 1 screen per second: title 0.2 s, each note about 0.3 s, all notes done within 0.7 s after the first note starts.

## 8. Exit animation

The Proof content leaves in the **hand-off to Challenge** (see `01 Hero.md` and `03 Challenge.md`): all Proof content (eyebrow, title, notes) moves up 120 px and fades to 0 together over the first 45% of the hand-off (0.45 screens). The grey background fades out over the first 72%.

No mask cuts the title mid-line. Eyebrow, title and all three notes move together.

## 9. Hover, focus and states

- Notes are not links. They have a hover state only on pointers: fill `accent-10`, border `accent`, top rule turns `accent`, lift 2 px, 0.15 s. Off with reduced motion.
- No focus ring because they are not interactive.

## 10. Reduced motion, fallback and no JavaScript

- Fallback (S, Short, reduced motion): grey background section with the title, the three notes in a column, 16 px apart. Fade-up reveal on enter. No reticle.
- Notes keep the top rule and border.

## 11. Accessibility

- Title is an `h2`. Notes are list items in a `ul`.
- The reticle is `aria-hidden`.
- Hidden or faded notes in staged mode stay in the DOM and in reading order.

## 12. Checks

- Distance from each note's nearest corner to the reticle ring is 24 px, within 2 px, on XL, L, M.
- No note crosses the header, the title or the screen edge.
- **Hold B is 3.15 to 3.95 screens (0.8 screens).** Everything is still and fully opaque.
- Proof exit: title and notes move 120 px together, no mid-line clipping.