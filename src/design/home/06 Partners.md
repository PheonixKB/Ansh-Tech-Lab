# 06 Partners (section 05, "Contributors & partners")

Uses `00 Shared Tokens and Screen Sizes.md`. A flat, single-row, horizontal logo marquee that scrolls right to left by itself in a seamless loop. The reticle fades out behind this section.

## 1. Purpose and copy

| Element | Text |
| --- | --- |
| Eyebrow | 05 / Contributors & partners |
| Heading | TRUSTED CONTRIBUTORS & PARTNERS (uppercase) |
| Caption | Partners and contributors, not customers or deployments. |
| Pause button | "Pause rotation", then "Play rotation" |

**Content rules.** A partner appears only with written approval from the admins (Harsh Panchal and Jay Makwana). INTERPOL needs written permission specifically. A logo is shown only if it is marked approved and a sanitized local file exists (metadata removed, self-hosted). Otherwise the tile shows the name as text. No image from another site. If approvals are missing at launch, the whole section stays out of production.

## 2. What changes by screen size

| | XL | L | M | T | S | Short |
| --- | --- | --- | --- | --- | --- | --- |
| Mode | Marquee | Marquee | Marquee | Marquee | Static grid | Static grid |
| Pin | Yes (hold) | Yes (hold) | Yes (hold) | Yes (hold) | No | No |
| Tile (w × h) | 240 × 120 | 220 × 110 | 200 × 100 | 168 × 84 | 100% × 88 | 100% × 88 |
| Tile padding | 20 | 18 | 16 | 12 | 12 | 12 |
| Tile gap | 24 | 24 | 24 | 16 | 12 | 12 |
| Speed (px/s) | 70 | 60 | 55 | 45 | n/a | n/a |
| Edge fade width X | 180 | 160 | 120 | 80 | n/a | n/a |
| Section padding | 120 | 96 | 88 | 72 | 56 | 56 |
| Caption → marquee gap | 48 | 48 | 40 | 32 | n/a | n/a |
| Columns (grid) | n/a | n/a | n/a | n/a | 2 | 4 |
| Columns 480–767 px | n/a | n/a | n/a | n/a | 3 | n/a |

Breakpoints: XL ≥ 1536 px, L 1280–1535, M 1024–1279, T 768–1023, S < 768. Short is height < 640 px (static grid, 4 columns) at any width.

## 3. Layout and positions

The section stays on the `alt` grey tone, scrolls normally (it is a hold within the scroll choreography, not pinned in place of the reticle), and its height is set by its content with the padding above.

Inside the container, in order: eyebrow, uppercase heading, then the caption "Partners and contributors, not customers or deployments." (Lead scale, `muted`).

Below the caption, a **full-bleed marquee** breaks out of the container and spans the full viewport width. The marquee viewport is `overflow-x: clip` with a CSS `mask-image` fade at both ends: `linear-gradient(to right, transparent, #000 X, #000 calc(100% - X), transparent)`, X = edge fade width above. No overlay elements or white gradients. 24 px under the marquee, the Pause button is right-aligned at the container's right edge.

| Item | Position |
| --- | --- |
| Eyebrow / Heading / Caption | Inside `container-site`, as now |
| Marquee viewport | Full viewport width, 48 / 48 / 40 / 32 px (XL / L / M / T) under the caption |
| Pause button | Right edge of `container-site`, 24 px under the marquee, 44 px high |

Section heights: padding-top / padding-bottom = 120 / 96 / 88 / 72 / 56 (XL / L / M / T / S). The section clips horizontally only (`overflow-x: clip`).

## 4. Type and colour

| Item | Size | Colour |
| --- | --- | --- |
| Eyebrow | Eyebrow | `accent-text` |
| Heading | H2 scale, uppercase | `primary` |
| Caption | Lead | `muted` |
| Partner name on a tile | 16 px, 600, uppercase, 0.06em | `primary` |
| Pause button | 14 px | `primary` on transparent with 1 px `primary` border |

Background: `alt` (grey). Tiles: `page` (white) fill, 1 px `line` border, square corners. No shadow, no grayscale filter, no scale, no 3D, no rotation. A hovered tile only changes its border to `accent` (0.15 s).

## 5. The marquee

One row of tiles. The track contains the partner set repeated enough times that one set plus the viewport is covered (computed from the measured set width and the viewport width; at least two sets). Each frame: `offset = (offset + speed × dt) mod setWidth`, then `transform: translate3d(−offset px, 0, 0)` on the track.

- Direction: right to left. Constant speed from the table above, time based (timestamp delta), identical at 60 and 144 Hz.
- Seamless loop: at the loop point nothing jumps (the repeated set makes the content identical at the wrap).
- **One** `requestAnimationFrame` callback, one `transform` on one element (the track). No per-tile transforms, no `filter`, no `will-change` on tiles (only `will-change: transform` on the track).
- Every tile the same size. The logo sits inside with `object-fit: contain`, centred, `max-width: 100%; max-height: 100%`, so wide and narrow logos both fit and nothing ever renders larger than its tile.
- `width`, `height`, `loading="eager"`, `decoding="async"` and a correct `alt` on each logo. The set width is measured after the images load (`img.decode()` / `load` event) with a `ResizeObserver` on the viewport and the first set.
- For decorative clones use `alt=""`. Where there is no approved local logo file, show the partner name as text (16 px, 600, uppercase, 0.06em, `primary`) in the same tile. A broken image icon must never appear.

## 6. Background image (reticle)

| Property | Value |
| --- | --- |
| Position | Stays at the bottom-right corner, no movement |
| Scale | 2.0 (1.4 on T) |
| Opacity | 0.50 → 0, linear |
| Window | From the end of the How it works hold until the Partners heading reaches the header |
| After 0 | `visibility: hidden`, restored on scroll back |

It must be at 0 before the marquee is fully visible.

## 7. Entry animation (scrubbed)

| Layer | Window (hold timeline) | Motion |
| --- | --- | --- |
| Tone | First 83% of the boundary | White → grey |
| Eyebrow | 0.06 – 0.24 | Up 28 px, 0 → 1 |
| Heading words | 0.14 – 0.24 | Up 32 px |
| Caption | 0.24 – 0.38 | Up 24 px |
| Marquee block (viewport + button) | 0.36 – 0.56 | Up 40 px, 0 → 1 |

The marquee starts moving only once it has finished fading in **and** it is on screen.

## 8. Pause rules

The rotation pauses and resumes smoothly (ease the speed to 0 and back over about 0.3 s, no jump) when:
- the pointer is over the marquee,
- keyboard focus is inside the section,
- the visitor presses the pause button (stays paused until pressed again),
- the section is off screen,
- the tab is hidden.

Resume from the same offset. Pause button: real `<button>`, 44 px high, 14 px text, `primary` text, transparent fill, 1 px `primary` border; hover fills `primary` with white text; focus is a 2 px `accent-text` outline with 2 px offset. Label "Pause rotation" / "Play rotation" (keep these words), `aria-pressed` kept in sync, label changes immediately on press. No inline `style=""` in the markup (the script may set `element.style`).

## 9. Exit animation

The section leaves with the page. Tone changes from grey to white over the first 83% of the Partners → Questions boundary. The marquee keeps its state and pauses once off screen.

## 10. Hover, focus and states

- Tile hover (pointer): border becomes `accent` (0.15 s); nothing else changes.
- Pause button: hover fills `primary`, text white. Focus 2 px outline. Label changes immediately on press.
- Tiles are not links and are not focusable. Clones are `aria-hidden`, `alt=""`, inert and not in the tab order.

## 11. Static grid (S, Short, reduced motion, no JavaScript)

| Property | Value |
| --- | --- |
| Columns | S: 2. 480 to 767 px: 3. Short: 4 |
| Tile | 100% wide, 88 px high, `page` fill, 1 px `line` border |
| Gap | 12 |
| Motion | None. Fade-up on enter, stagger 0.05 s (not with reduced motion) |
| Pause button | Hidden |

## 12. Accessibility

- A readable list (`ul`, `role="list"`) holds each partner once in data order; logo `alt` = partner name. When the marquee is active the list is visually hidden with a screen-reader-only class (not `display: none`) so it is still read once.
- The marquee track is `aria-hidden`; clone sets carry `alt=""` and are inert / not focusable. A screen reader reads each partner exactly once and does not read the clones.
- The pause button is reachable by keyboard and has a clear label ("Pause rotation" / "Play rotation"), with `aria-pressed` in sync.

## 13. Performance

- One `requestAnimationFrame` callback; one `transform` on the track only. Only `transform`/`opacity` change. No `filter` on moving tiles.
- No inline `style=""` attributes in the markup (strict CSP). Script may set `element.style`.
- p95 frame time 20 ms or less under 4× CPU slowdown.

## 14. Checks

- No logo is larger than its tile at any width from 360 to 2560 px. No broken image icons. No horizontal page scroll at 360 px.
- The Partners section is no taller than heading + caption + one tile row + button + padding (about 700 to 800 px at XL).
- The marquee has no empty gap at the left or right edge at any time on 1280, 1440, 1840 and 2560 px screens (full loop, first and last frame of the seam).
- Speed is within 2% of the target on every class, measured over 10 s, and identical at 60 and 144 Hz.
- Mean frame-to-frame change per second varies by less than 10% across a full loop (no breathing, no jumps at the seam).
- Pause: pointer over, focus inside, the button, off screen and a hidden tab each stop it smoothly and resume it from the same position. The button label and `aria-pressed` agree.
- A screen reader reads each partner exactly once, in data order, and does not read the clones. Tab order does not enter the clones.
- No layout shift (CLS 0) when logos load. No inline `style=""` in the markup (check the built HTML).
- Reduced motion, S (390 px wide), Short (1366 × 600) and no-JavaScript all show the static grid with all logos visible and sized correctly.
