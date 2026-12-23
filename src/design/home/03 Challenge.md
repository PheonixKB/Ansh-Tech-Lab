# 03 Challenge (section 02, "The challenge")

Uses `00 Shared Tokens and Screen Sizes.md`. Shows why digital evidence is hard. Text on the left, a belt of four cards on the right, the reticle in the top-right corner.

## 1. Purpose and copy

| Element | Text |
| --- | --- |
| Eyebrow | 02 / The challenge |
| Heading | Digital evidence rarely sits in one place. |
| Lead | Investigators work across open sources, captured devices, field scenes and encrypted channels. Each one needs its own method before anything can be connected. |
| Cards | Four cards, one pain point each, from `data/solutions.ts` (number, category, title, one-sentence description). Keep the wording in the data file |

## 2. What changes by screen size

| | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Mode | Staged | Staged | Staged | Staged | Fallback |
| Cards | Belt on the right | Same | Same | Belt on the right, narrow | Vertical list |
| Slots on the belt (S) | 3 | 3 | 3 | 2 | n/a |
| Text column width | 40% | 40% | 44% | 52% | 100% |

## 3. Layout and positions (staged)

Screen coordinates at L (1440 × 900), header bottom at y = 72.

| Item | Position |
| --- | --- |
| Eyebrow | Left edge at the container left edge (x = 170), top 24 px under the header (y = 96) |
| Heading | Left edge 170, 16 px below the eyebrow, max 16 ch (about 560 px), 3 lines |
| Lead | Left edge 170, 24 px below the heading, max 60 ch (about 520 px) |
| Cards | Right side, on the belt (section 5). The widest card's left edge is no further left than 56% of the width |
| Reticle centre | (1440, 72), the top-right corner under the header |

Text column left edge: XL 370 (container-centred) or 24 + padding on smaller, L 170, M 24, T 24. Text column right limit is 24 px left of the leftmost card slot's left edge.

Vertical position of the text block: its top is at the eyebrow's y and it does not move while pinned. Total block height on L is about 400 px, so it ends near y = 500.

## 4. Type and colour

| Item | Size | Colour |
| --- | --- | --- |
| Eyebrow | Eyebrow | `accent-text` |
| Heading | H2 | `primary` |
| Lead | Lead | `muted` |
| Card number and category | Small | `accent-text` for the number, `secondary` for the category |
| Card title | Card title | `primary` |
| Card body | Body | `muted` |
| Card link ("Explore" or similar) | Small, 600 | `accent-text` |

Background: `page` (white). Card fill `alt`.

## 5. Cards and the belt

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Size (w × h) | 320 × 210 | 300 × 200 | 270 × 190 | 240 × 170 | 100% × auto |
| Padding | 24 | 24 | 20 | 16 | 20 |
| Pitch along the belt | 234 | 224 | 214 | 186 | n/a |
| Ring outer radius | 580 | 454 | 370 | 233 | n/a |
| Belt radius (ring + 24, 16 on T) | 604 | 478 | 394 | 249 | n/a |

Card style: `alt` fill, no shadow, square, a 72 px × 2 px `line-strong` rule at the top-left inside the padding, 1 px `line` border. Content order: number and category row (small), title, body, link at the bottom.

**How the belt works.** One number `u` (measured in card pitches) places every card, and the card's **top-right corner** rides a path:
1. Slots on a circle of radius = belt radius, centred on the reticle centre (the screen's top-right corner). The slots are spaced one pitch apart along the circle, and a card in the first slot is the one nearest the bottom of the circle.
2. Cards that have passed the last slot continue up the circle and are clipped under the header.
3. Cards waiting to enter are parked one card height below the last slot and just beyond the right edge. They rise diagonally into the last slot, always one card gap clear of the card ahead.

Exact slot positions come from the belt formula, so they are not listed here. What must hold:
- Card nearest corner to the ring is 24 px clear (±2 px).
- Cards never overlap each other or the text column, and never touch the screen edge: cards stop 24 px short of the right edge except while entering.
- At rest (intro hold) the first 3 cards are visible, evenly stepped.

**T:** two cards visible, belt radius 249 px, text column 52% wide with the heading at 38 px.

**S (fallback):** cards in a vertical list, 16 px apart, full width, each with the same content and the top rule.

## 6. Background image (reticle)

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Centre | Top-right corner under the header | Same | Same | Same | None |
| Scale | 2.0 | 2.0 | 2.0 | 1.4 | n/a |
| Opacity | 0.50 | 0.50 | 0.50 | 0.45 | n/a |

It arrives from the Proof corner during the hand-off (rises up the right edge) and stays fixed through the whole carousel.

## 7. Entry animation (scrubbed)

**Hand-off from Proof (1 screen, `HANDOFF_VH = 1`)**

| Layer | Window (of hand-off) | Motion |
| --- | --- | --- |
| Proof content | 0 – 0.45 | Up 120 px, fade out |
| Grey background | 0 – 0.72 | 1 → 0 |
| Reticle | 0 – 0.72 | Up the right edge, scale 2.2 → 2.0, opacity 0.55 → 0.50 |
| Eyebrow | 0.35 – 0.55 | Up from 28 px, 0 → 1 |
| Heading (swipe-up mask) | 0.38 – 0.70 | Words slide up from behind a mask |
| Lead (line mask) | 0.50 – 0.85 | Lines slide up from behind a mask, stagger 0.04 per line |
| Cards | 0.50 – 1.00 | `u` goes from −S to 0 so the cards emerge in order |
| Card text | When the card is within one pitch of its final slot | Title swipes up first (first 40%), then sentence lines (stagger 0.12) |

**Intro hold** (0.4 screens): text complete, cards still. After it the carousel starts.

## 8. Card carousel (the main scroll motion)

- 4 steps. Each step is `step` screens (default 0.22 = 198 px of scrolling on L) and moves the belt by **one pitch** (224 px on L). Linear, no pause between steps.
- Card speed ratio on L = 224 ÷ 198 = 1.13. Same ratio on every size when pitch/(step × height) is held near 1.1, so on XL the pitch is 234 and the step is 0.22 × 1020 = 224 px (ratio 1.04), on T 186 ÷ (0.22 × 1112 = 245) = 0.76 (acceptable).
- The first card leaves under the header, one card per step. The last card leaves exactly when the pin ends. **No dead scroll after the last card.**

## 9. Exit animation

The Challenge text leaves with the stage when the pin ends (normal scroll, no extra animation). The reticle leaves along the top edge to the Solution corner (see `04 Solution.md`) and the background fades from white to grey.

## 10. Hover, focus and states

- Card hover (pointer only): fill `accent-10`, top rule turns `accent`, lift 2 px, 0.15 s. Not played during a scroll step.
- Card link focus: 2 px outline. Tabbing to a card that is still off belt scrolls the page to the step where it is visible and finishes its reveal.
- Hidden cards (not yet entered or already left) are `aria-hidden` and not focusable while hidden.

## 11. Reduced motion and no JavaScript

Same as fallback: text, then four cards in a column. All cards complete.

## 12. Accessibility

- Heading is an `h2`. Cards are in a `ul`, each card an `li` with an `h3`.
- Reading order is the same as the DOM order: eyebrow, heading, lead, cards 1 to 4.

## 13. Checks

- Card text is never cut off at the card edges.
- On L the first 3 cards fit, none under the header at rest.
- Speed ratio is measured and recorded for XL, L, M and T.
- Reverse scroll reproduces every position exactly.