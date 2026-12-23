# 04 Solution (section 03, "The solution")

Uses `00 Shared Tokens and Screen Sizes.md`. Mirror of the Challenge: reticle in the **top-left** corner, cards on the left, and one **right-aligned** text block on the right.

## 1. Purpose and copy

| Element | Text |
| --- | --- |
| Eyebrow | 03 / The solution |
| Heading | Specialized tools. One investigative purpose. |
| Lead | Four solutions across collection, correlation and analysis, built for investigation teams. |
| Links | For law enforcement ↗ and For corporate security ↗ |
| Cards | STROTPRAGNA, Dronlyzer, Fingerprint Kit, LEA Solutions, each with a number and category, product name, blurb and "Explore solution ↗" |

## 2. What changes by screen size

| | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Mode | Staged | Staged | Staged | Staged | Fallback |
| Cards | Belt on the left | Same | Same | Same, narrow | List |
| Text block width | 30% of width | 30% | 34% | 40% | 100% (left aligned in fallback) |
| Text alignment | Right | Right | Right | Right | Left |
| Right edge of card column | 62% | 66% | 62% | 54% | n/a |

## 3. Layout and positions (staged)

At L (1440 × 900), header bottom y = 72.

| Item | Position |
| --- | --- |
| **Eyebrow** | **Top-right corner of the section**: right edge 24 px from the screen's right edge (x = 1416), 24 px below the header (y = 96). Right aligned. Always visible, z-index above the card viewport |
| **Text block** | One block, right aligned. Right edge at x = 1416 (24 px from the screen edge, the same as the header's right padding). Width 30% of screen (about 432 px), so left edge at x = 984 |
| Heading | Starts 72 px below the eyebrow (y ≈ 186), right aligned, 3 or 4 lines, max 14 ch |
| Lead | 24 px below the heading, right aligned, max 34 ch |
| Links | 24 px below the lead, one row, right aligned, 16 px between, no wrapping on XL, L, M (they wrap to two rows on T) |
| Reticle centre | (0, 72), the top-left corner under the header |
| Cards | Left side, on the belt (section 5) |

By class: text block left edge XL 1288 (width 552), L 984 (432), M ≈ 790 (width 360), T ≈ 500 (width 310 at 834). The block stays 24 px clear of the card column. Nothing touches a screen edge. The block does not move sideways during the pin. Its vertical centre sits at about 46% of the screen height.

**Eyebrow rule:** the eyebrow shows in the staged layout. A previous version hid it. If it is missing at any scroll position in the pin, that is a bug (check the entrance states and the swipe-mask overflow).

## 4. Type and colour

| Item | Size | Colour |
| --- | --- | --- |
| Eyebrow | Eyebrow | `accent-text` |
| Heading | H2 | `primary` |
| Lead | Lead | `muted` |
| Links | Small, 600, 15 px on L | `accent-text` |
| Card number and category | Small | `accent-text`, `secondary` |
| Card title (product name) | Card title | `primary` |
| Card blurb | Body | `muted` |
| Card link | Small, 600 | `accent-text` |

Background: `alt` (grey) with cards in `page` (white) fill so they stand out on grey. A 1 px `line` border.

## 5. Cards and the belt

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Size (w × h) | 320 × 210 | 300 × 200 | 270 × 190 | 240 × 170 | 100% × auto |
| Padding | 24 | 24 | 20 | 16 | 20 |
| Pitch | 234 | 224 | 214 | 186 | n/a |
| Ring outer radius | 580 | 454 | 370 | 233 | n/a |
| Belt radius | 604 | 478 | 394 | 249 | n/a |

- The card's **top-left corner** rides the belt (mirror of Challenge), 24 px outside the ring on XL, L, M and 16 px on T.
- Cards enter through the **left** gate, rising diagonally from below-left. Card 1 first.
- The card column's right edge never passes the limit in section 2, so there is always a clear gutter of at least 24 px to the text block.
- Each card ends with "Explore solution ↗". The whole card is a link to its solution page. The product name is the accessible label.
- Card number format "01" to "04".

## 6. Background image (reticle)

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Centre | Top-left corner under the header | Same | Same | Same | None |
| Scale | 2.0 | 2.0 | 2.0 | 1.4 | n/a |
| Opacity | 0.50 | 0.50 | 0.50 | 0.45 | n/a |

Arrival: travels along the top edge from the Challenge corner, right to left, linearly. Stays fixed through lead-in, carousel and lead-out. Leaves in the next transition (see `05 How It Works.md`).

## 7. Entry animation (scrubbed)

Travel from Challenge: about 1.0 screen.

| Layer | Window (of the entry) | Motion |
| --- | --- | --- |
| Tone | First 83% | White → grey |
| Reticle | Whole travel | Top-right → top-left |
| Eyebrow | 0.06 – 0.24 | Up 28 px, 0 → 1 |
| Heading words | 0.14 – 0.24 (stagger 0.008) | Up 32 px, 0 → 1, masked swipe |
| Lead | 0.24 – 0.38 | Up 24 px, masked swipe |
| Links | 0.36 – 0.51 | Up 24 px, 0 → 1 |
| Cards | **Last 40% of the travel, linear `u` from −S to 0** | Cards enter through the left gate, one pitch per step |
| Card text | Within one pitch of the final slot | Title swipe, then lines |

The text block is right aligned, so lines grow from the right edge: masked swipes start from the line's right edge.

## 8. Card carousel

| Phase | Length (screens, balanced) |
| --- | --- |
| Lead-in hold | 0.30 |
| Carousel | 4 × 0.22 = 0.88, linear |
| Lead-out hold | 0.20 |

- One step moves the belt one pitch. L ratio 224 ÷ 198 = 1.13. Same check as Challenge.
- **The carousel starts right after the lead-in and ends exactly at the start of the lead-out. The pin ends after the lead-out.**
- **Crucially: `u` is a linear function of scroll across the entire carousel window (lead-in + carousel + lead-out). No accelerating phase. The entry window is chosen so that the speed ratio is 1.0–1.3 consistently.**
- The carousel position is computed from the real pin length, not a fixed 72% of it.

## 9. Exit animation

After the lead-out the section leaves with the page. The reticle travels down the left edge and along the bottom (see `05 How It Works.md`), and the grey fades to white over the first 83% of the travel. The text block and the cards move up with the page and are clipped under the header.

## 10. Hover, focus and states

- Card hover: fill `accent-10`, border `accent`, top rule `accent`, the arrow moves 3 px, 0.15 s.
- Link hover: underline, 0.15 s.
- Focus: 2 px outline on each card and link. Keyboard tabbing scrolls the pin to the step where the card is visible and finishes the reveal.
- The three text elements (heading, lead, links) are links or text only. No popups.

## 11. Reduced motion and no JavaScript

Fallback layout, all left aligned: eyebrow, heading, lead, links, then the four cards in a column with 16 px between them. The right-aligned layout is only for staged mode.

## 12. Accessibility

- DOM order: eyebrow, heading, lead, links, cards. It stays like that in every layout.
- Hidden cards in staged mode are `aria-hidden` while off the belt.

## 13. Checks

- The heading does not touch the reticle's ring at any scroll position (24 px clear minimum).
- The text block's right edge matches the header's right padding within 1 px.
- The eyebrow is visible and in the top-right corner.
- Card speed ratio is recorded for each class. The page length stays near the targets.
- `u` is linear across the carousel: 5 equal slices of the entry, every slice within 1.0–1.3 speed ratio, slices differ by less than 25%.