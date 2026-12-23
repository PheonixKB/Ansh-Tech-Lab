# 00 Shared tokens and screen sizes

Every section file (01 to 08) refers to the names and numbers here. Change a value here and in the section file together.

## 1. Screen size classes

| Class | Width | Mode | Reference screen for testing |
| --- | --- | --- | --- |
| **XL** | 1536 px and up | Staged | 1840 × 1020 |
| **L** | 1280 to 1535 px | Staged | 1440 × 900 (main reference) |
| **M** | 1024 to 1279 px | Staged | 1180 × 800 |
| **T** (tablet) | 768 to 1023 px | Staged, reduced | 834 × 1112 portrait and 1024 × 768 landscape |
| **S** (small) | under 768 px | Fallback | 390 × 844 and 360 × 740 |
| **Short** | any width, height under 640 px | Fallback | 1366 × 600 |

- **Staged** means pinned sections, the travelling reticle, belts and the 3D carousel. It needs width at least 768 px, height at least 640 px, and no reduced-motion preference.
- **Fallback** means normal stacked scrolling, no pins, no travelling reticle, a short fade-up when a section enters the screen, and static grids instead of belts and carousels.
- A person who turns reduced motion on gets the fallback at any size, with no fade-up either (content simply appears).

## 2. Colour

| Token | Value | Use |
| --- | --- | --- |
| `primary` | `#000000` | Headings, primary button text on light, strong lines |
| `text` | `#222226` | Body text |
| `muted` | `#3F3F44` | Lead text, card bodies, captions. Minimum contrast 4.5:1 on white and on grey |
| `secondary` | `#6B6B72` | Large-size secondary text only (18 px and up) and icons. Not for small body text |
| `accent` | `#449CF8` | Reticle, rules, number markers, button fill, focus outline fill |
| `accent-text` | `#1764C0` | Any blue text or link on white or grey (contrast 5.9:1) |
| `accent-10` | `#ECF5FE` | Hover and lit-state fill (accent at 10% over white) |
| `accent-20` | `#D9EBFD` | Pressed state |
| `page` | `#FFFFFF` | Page tone background |
| `alt` | `#F2F2F2` | Alt tone background, step cards, notes |
| `line` | `#E3E3E3` | Hairlines, card borders, FAQ dividers |
| `line-strong` | `#222226` | The 4.5 rem rule above cards, 1 px, `primary` at 100% |
| `footer` | `#222226` | Footer background, text `#FFFFFF` and `#C9C9CE` |

Colour grading rules:
- Alternate tones in this order: Hero page, Proof alt, Challenge page, Solution alt, How it works page, Partners alt, Questions page, CTA alt, footer dark.
- The only chromatic colour is the accent blue. No gradients (except the 2-stop edge fades in Partners), no coloured shadows, no photos.
- The reticle is drawn in accent blue at the opacity set in each section file. Where it passes behind a card, the card's own fill hides it, so contrast of text on cards is always measured against the card fill.

## 3. Type scale (Chakra Petch)

| Role | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Display (hero title) | 64 / 68 | 56 / 62 | 48 / 54 | 40 / 46 | 34 / 40 |
| H2 (section heading) | 56 / 62 | 52 / 58 | 44 / 50 | 38 / 44 | 30 / 36 |
| Lead | 20 / 30 | 18 / 28 | 18 / 28 | 17 / 26 | 16 / 25 |
| Body | 16 / 25 | 15 / 24 | 15 / 24 | 15 / 24 | 15 / 24 |
| Card title | 22 / 28 | 20 / 26 | 19 / 25 | 18 / 24 | 18 / 24 |
| Small, link, number | 14 / 20 | 14 / 20 | 13 / 19 | 13 / 19 | 13 / 19 |
| Eyebrow | 13 / 18 | 13 / 18 | 12 / 17 | 12 / 17 | 12 / 17 |

Size / line height, in px. Weights: display and H2 600, card title 600, lead and body 400, eyebrow 600 with letter spacing 0.08em and uppercase, numbers 600. Heading letter spacing −0.01em. Maximum line length: headings 16 ch, lead 60 ch, card body 34 ch.

## 4. Spacing

| Token | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Container max | 1100 | 1100 | 1100 | full | full |
| Side padding | 24 | 24 | 24 | 24 | 16 |
| Section top padding (fallback) | 120 | 96 | 88 | 72 | 56 |
| Section bottom padding (fallback) | 120 | 96 | 88 | 72 | 56 |
| Eyebrow to heading | 16 | 16 | 16 | 14 | 12 |
| Heading to lead | 24 | 24 | 20 | 20 | 16 |
| Lead to next block | 48 | 48 | 40 | 32 | 28 |
| Card gap | 24 | 24 | 24 | 16 | 16 |

In staged mode the text starts 24 px below the header. The header's height is read from the page, about 72 px on L.

## 5. Buttons, links, focus

- Button: square corners, min height 44 px, padding 0 24 px, text 15 px semibold. Primary: `accent` fill, `primary` text, an ↗ arrow. Secondary: transparent, 1 px `primary` border, `primary` text.
- Hover (desktop): primary fill turns `#2F86E8` in 0.15 s, and the arrow moves 3 px up and right. Secondary fills `primary` with white text.
- Pressed: `accent-20` fill or a 1 px downward shift, no scale.
- **Focus:** 2 px `accent-text` outline with 2 px offset on every interactive element, always visible with keyboard.
- Text link: `accent-text`, underline on hover, 0.15 s.
- Touch: any tap target at least 44 × 44 px.

## 6. Pop-ups and overlays

The home page has **no modals, cookie banners or tooltips of its own**. The things that appear on top of content are:
- the header's mobile menu panel (small and tablet widths): full width under the header, white, slides down 0.25 s,
- hover and focus states on cards and buttons (see each section file),
- the open state of each FAQ item,
- the Partners pause button label change.

Do not add any popup that blocks reading. If a cookie or consent notice is ever needed it is a separate decision, and it must not be placed over the reticle or cards.

## 7. Motion rules

- Easing: scrubbed motion is linear. Non-scrubbed UI motion (hover, accordion, menu) uses `power2.out`, 0.15 to 0.3 s.
- Only `transform` and `opacity` change on scroll. No `filter`, no layout properties.
- Everything staged is a pure function of the smoothed scroll position and reverses exactly when scrolling up.
- **Reveal pattern (staged, scrubbed):** eyebrow 0.06 to 0.24, heading words 0.14 to 0.24 (stagger 0.008), lead 0.24 to 0.38, large blocks 0.36 to 0.56 (stagger 0.02), small items 0.36 to 0.51. Move distances: eyebrow 28 px, heading 32 px, lead 24 px, blocks 40 px, small items 24 px. All move up while fading in from opacity 0.
- **Fallback reveal:** fade up 24 px, 0.5 s, `power2.out`, items staggered by 0.08 s, starting when 15% of the item is in view, played once. Not played with reduced motion.
- Pace presets: see `design-home-page.md` section 3.4 (`balanced` default: 0.22 screens per card).
- Frame rate: 60 fps target, at least 26 of 30 changed frames per second in a recording, p95 frame time 20 ms or less under 4× CPU slowdown.

## 8. Reticle size by screen class

| Class | Ring outer radius | Where it sits in staged mode |
| --- | --- | --- |
| XL | 31.5% of width, capped at 580 px | Corners as set in each section file |
| L | 31.5% of width (454 px at 1440) | Same |
| M | 31.5% of width (about 370 px) | Same |
| T | 28% of width (about 233 px at 834) | Same, cards and text adapt (see sections 03 and 04) |
| S and Short | No travelling reticle. A static, decorative reticle only in the hero (see 01) | Hidden in every other section |

Clearance between the ring and any card or loose text: 24 px on XL, L, M, and 16 px on T.

## 9. Layers (z-index, bottom to top)

1. Tone layer (page or alt background)
2. Reticle layer
3. Section content (text and cards)
4. Section eyebrow in staged Solution (above the card viewport)
5. Header (always on top)
6. Header mobile menu panel

## 10. Test screens for every section

For each section file, check XL, L, M, T portrait, T landscape, S (390 wide) and Short, each in forward and reverse scroll, with and without reduced motion.
