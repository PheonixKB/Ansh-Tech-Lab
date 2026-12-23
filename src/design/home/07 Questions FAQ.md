# 07 Questions (section 06, "Questions")

Uses `00 Shared Tokens and Screen Sizes.md`. Answers the doubts a buyer has before booking a demo. No reticle in this section.

## 1. Purpose and copy

| Element | Text |
| --- | --- |
| Eyebrow | 06 / Questions |
| Heading | Questions teams ask before a demo. |
| Items | Five questions from `data/home.ts`: who the solutions are for, which solution is right for a team, what happens when you request a demo, whether case details can be sent through the website (no), and whether the site shows real case data (no). Use the exact wording in the data file |

Answer rules: short, plain, no statistics. Never invite someone to send case details through the website.

## 2. What changes by screen size

| | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Mode | Normal scroll with reveal | Same | Same | Same | Fallback reveal |
| Layout | 2 columns (text left, list right) | Same | Same | 1 column | 1 column |
| Pin | No | No | No | No | No |

This section does not need a pin. It fits on screen without one.

## 3. Layout and positions

| Item | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Section padding top and bottom | 120 | 96 | 88 | 72 | 56 |
| Left column (eyebrow, heading) | 400 wide, left edge 370 | 400, 170 | 340, 24 | 100% | 100% |
| Right column (list) | 640 wide, starts 48 px right of the left column | 640 | 600 | 100% | 100% |
| Column gap | 80 | 60 | 48 | n/a | n/a |
| Left column top | Eyebrow at the section's top padding. Heading 16 px below | | | | |

At L (1440): the left column spans x = 170–570, the list spans x = 630–1270. The left column is **sticky** while the list scrolls, starting 96 px under the header (staged sizes only), so the heading stays next to the list.

## 4. Type and colour

| Item | Size | Colour |
| --- | --- | --- |
| Eyebrow | Eyebrow | `accent-text` |
| Heading | H2 | `primary` |
| Question text | 20 px (XL 22, M 19, T 18, S 17) / 28, weight 600 | `primary` |
| Answer text | Body (XL 17) | `muted` |
| Plus or minus icon | 20 px, 2 px stroke | `primary` (open: `accent-text`) |

Background: `page` (white). Dividers 1 px `line`.

## 5. Items (the accordion)

| Property | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Closed item height | 80 | 72 | 72 | 68 | 64 minimum |
| Padding | 24 0 | 24 0 | 22 0 | 20 0 | 18 0 |
| Answer top gap | 12 | 12 | 12 | 10 | 10 |
| Answer max width | 56 ch | 56 ch | 56 ch | 100% | 100% |
| Icon position | Right edge of the item, vertically centred with the first question line | | | | |

- Each item is a native `<details>` with a `<summary>`. A thin divider sits between items and below the last.
- Several items may be open at the same time. Opening one does not close another.
- The first item is closed at load. Do not open any automatically.
- Tap target is the whole summary row (at least 44 px high).

## 6. Background image

None. The reticle is not visible in this section (it faded out in Partners). The tone layer is the only background.

## 7. Entry animation

**Staged sizes (XL, L, M, T), scrubbed:** the standard reveal (eyebrow, heading) then the items.

| Layer | Window | Motion |
| --- | --- | --- |
| Tone | First 83% of the Partners → Questions boundary | Grey → white |
| Eyebrow | 0.06 – 0.24 | Up 28 px, 0 → 1 |
| Heading words | 0.14 – 0.24 | Up 32 px |
| Items | 0.36 – 0.56, stagger 0.05 of progress per item | Up 32 px, 0 → 1, dividers draw from left to right with `scaleX` 0 → 1 |

The whole reveal takes about 0.7 screens of scroll.

**S and Short, and reduced motion:** fade up 24 px, 0.5 s, stagger 0.08 s (no animation with reduced motion).

## 8. Open and close animation

- Opening: the answer's height animates from 0 to its natural height in 0.25 s (`power2.out`), while the answer fades from 0 to 1 over 0.2 s. The icon turns from plus to minus (the vertical bar rotates 90° and fades) in 0.2 s.
- Closing: reverse, 0.2 s.
- After every open or close finishes, the scroll system refreshes its measurements (`ScrollTrigger.refresh()`), so the pins before and after stay correct.
- With reduced motion, the item opens and closes instantly.

## 9. Exit animation

None specific. The section scrolls out normally. Tone changes from white to grey over the first 83% of the boundary to the CTA.

## 10. Hover, focus and states

- Hover on a closed summary (pointer): question text `accent-text`, 0.15 s. Background stays white.
- Hover on an open summary: no change.
- Focus: 2 px `accent-text` outline with 2 px offset around the summary row.
- Pressed: background `accent-10` for the duration of the press.
- Keyboard: Enter or Space toggles, as in native `<details>`.

## 11. Accessibility

- Native `details` and `summary`, so no ARIA is needed.
- The icon is `aria-hidden`.
- Hidden answers are not in the tab order. Links inside an answer are reachable when it is open.
- Text contrast: all text on white at least 4.5:1.

## 12. Checks

- The sticky left column never overlaps the list.
- Opening the last item on a short screen keeps the answer fully visible (scroll into view if needed, smooth, 0.3 s).
- After closing an item, the CTA's reveal still starts at the right moment.
