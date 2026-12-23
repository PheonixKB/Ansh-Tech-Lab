# Home page: sections and transitions, in detail

Companion to `design-home-page.md`. That file says what the page is. This one gives numbers: where things sit, how long each animation takes, and how fast it runs.

## 0. How to read the numbers

**Reference screen:** 1440 × 900 px, header about 72 px tall (always read the real `headerBottom` from the DOM). Also check 1840 × 1020. Staged mode only; the fallback has no pins.

**Scroll lengths** are in screens (1 screen = viewport height = 900 px at the reference). The code constants are written in screens.

**Reveal time.** Staged animations are scrubbed by scroll, so their duration is a distance, not seconds. To give a feel for seconds, this document uses a **nominal scroll speed of 1 screen per second** (about 900 px/s, a brisk mouse-wheel flick). At that speed, 0.22 screens takes 0.22 s. A slow reader at 0.25 screens/s sees the same animation four times slower. ScrollSmoother adds about 0.3 s of smoothing lag on top, which is why everything is read from the smoothed position.

**Frame rate targets (all staged scrolling):**

| Measure | Target | How to test |
| --- | --- | --- |
| Rendering rate | 60 fps on a 60 Hz screen (one update per `requestAnimationFrame`) | Playwright, `requestAnimationFrame` counter |
| Changed frames in a 30 fps screen recording during a steady scroll | At least 26 of 30 per second | `fdiff.py` frame-diff |
| Frame time, p95 | 20 ms or less under a 4× CPU slowdown | `tests/perf/scroll-perf.spec.ts` |
| Longest single frame | 50 ms or less | Same |
| Layout / style recalculations during scroll | 0 per frame, only `transform` and `opacity` change | Performance trace |

Card and reticle positions are snapped to whole device pixels. The reticle's position is a pure function of the smoothed scroll position, computed in one ticker callback per frame.

**Whole-page length at the `balanced` preset (target):** about 6.8 screens for the first pin, plus about 1.4 for Solution, and then the normal page. The whole page should come out near **20 to 26 screens**, not the 227 it is now. Re-measure after each change.

## 1. Page timeline at a glance

Scroll positions are measured from the top of the page, in screens, for the `balanced` preset. They are derived from the constants, so re-check them against the build.

| From | To | Event |
| --- | --- | --- |
| 0.00 | 0.54 | **Hero hold A.** Nothing moves |
| 0.54 | 1.35 | Hero text leaves |
| 1.35 | 3.15 | Reticle travels to the proof corner. Proof text and notes arrive. Grey fades in |
| 3.15 | 4.50 | **Proof hold B.** Nothing moves |
| 4.50 | 5.50 | **Proof → Challenge hand-off** |
| 5.50 | 5.90 | Challenge intro hold (heading only) |
| 5.90 | 6.78 | Challenge carousel, 4 steps of 0.22 |
| 6.78 | about 7.8 | **Challenge → Solution travel**, Solution text reveals, cards enter |
| about 7.8 | about 9.2 | Solution lead-in 0.30, carousel 4 × 0.22, lead-out 0.20 |
| about 9.2 | about 10.4 | **Solution → How it works travel** (new) |
| about 10.4 | about 11.4 | How it works hold, steps light up |
| about 11.4 | about 12.4 | **How it works → Partners** (reticle fades) (new) |
| about 12.4 | about 13.6 | Partners hold, carousel running |
| after | | Questions, CTA, footer at normal scroll |

Layer order, bottom to top: tone layer (page or alt background), reticle layer, section content (cards and text), header.

## 2. Reticle positions (every stop)

The reticle is a 600-unit drawing shown at 1240 px (scale 2.0) or 1364 px (scale 2.2). At scale 2.0 the outer ring radius is about 454 px (31.5% of width at 1440 px). Its centre is the point listed below. Parts of the ring that fall off the screen are clipped.

| Stop | Centre (x, y) at 1440 × 900 | Scale | Opacity | Notes |
| --- | --- | --- | --- | --- |
| **R0 Hero** | About (1010, 480), right of centre, vertically centred under the header | 0.45 of 2.2 (620 px) | 1.0 | Fixed during hold A and while hero text leaves |
| **R1 Proof** | (1440, 900), the bottom-right corner | 2.2 (1364 px) | 0.55 | The ring reaches 505 px left and 505 px up from the corner |
| **R2 Challenge** | (1440, 72), the top-right corner under the header | 2.0 (1240 px) | 0.50 | Ring reaches 454 px left and down. Cards sit 24 px outside the ring |
| **R3 Solution** | (0, 72), the top-left corner under the header | 2.0 | 0.50 | Mirror of R2 |
| **R4 How it works (new)** | (1440, 900), the bottom-right corner | 2.0 | 0.50 | Ring reaches 454 px left and up. The lead text's right edge (about 842 px) is 144 px clear of the ring's left end at the bottom edge (986 px) |
| **R5 Partners (new)** | (1440, 900) | 2.0 | 0.50 → 0 | Does not move. Hidden once at 0 |

**Travel between stops**

| Leg | Path | Easing |
| --- | --- | --- |
| R0 → R1 | Straight line, with scale growing from 0.45 to 1.0 of 2.2 | Linear, scrubbed, progress 0.30–0.70 of pin 1 |
| R1 → R2 | Straight up the right edge. The centre's x stays at 1440 and its y goes from 900 to 72. Scale eases from 2.2 to 2.0 | Eased to settle at 0.72 of the hand-off |
| R2 → R3 | Straight left along the top edge, y fixed at the header bottom, x from 1440 to 0 | Linear, over the boundary travel. Tone fade runs in the first 83% (35/42) |
| R3 → R4 (new) | Two legs. Down the left edge (x = 0, y from 72 to 900, 828 px), then along the bottom edge (y = 900, x from 0 to 1440, 1440 px). Distance-weighted: 36% of the travel on the first leg, 64% on the second | Linear, no easing at the corner |
| R4 → R5 (new) | No movement | Opacity only, linear |

The reticle never crosses loose text or a card on its way. During R3 → R4 the Solution cards have already left, and the How it works content is still hidden (opacity 0).

## 3. Section by section

For each section: what is on screen, where it sits, the background, and the motion inside the section. Boundaries are in section 4.

### 3.1 Hero

| Item | Position and look |
| --- | --- |
| Background | Page tone, white `#FFFFFF`. The tone layer is at page tone |
| Reticle | R0, right of centre, 620 px, opacity 1 |
| Eyebrow | Centred, 24 px below the header. Blue, 13 px, uppercase tracking 0.08em |
| Title | Centred, max width 18 ch per line, about 56 px at 1440 px (clamp 40 to 64), weight 600. Sits about 120 px above the vertical centre |
| Promise | Centred under the title, 18 px, muted, max 60 ch, 24 px gap |
| Buttons | Centred row under the promise, 32 px gap above, 16 px between buttons. Primary has the accent fill, secondary is outlined. Min height 44 px |
| Header | Logo left, navigation right. Always visible |

**Motion**

| Time (screens) | What happens |
| --- | --- |
| 0 – 0.54 | Hold A. All static. The visitor sees the finished hero |
| 0.54 – 1.35 | Hero text leaves. Order: eyebrow, title words (stagger 0.015 of progress), promise, buttons. Each element moves up 32 px and fades to 0 |

The hero's text reveal on page load is not scrubbed: the page opens complete, with no loading animation. Total reveal time on load: 0 s.

### 3.2 Proof (01 / Built on specialist experience)

| Item | Position and look |
| --- | --- |
| Background | Grey tone `#F2F2F2`, fades in from 0 to 1 between progress 0.30 and 0.65 of pin 1 (screens 1.35–2.93) |
| Reticle | R1 bottom-right corner, 1364 px, opacity 0.55 |
| Eyebrow | Left edge aligned with the container left edge (container left, 170 px at 1440), 24 px below the header |
| Title | Left aligned, same x as the eyebrow, 16 px below it. Max 14 ch per line (about 540 px wide), 48 px |
| Notes | 3 notes on an arc around the reticle's outer ring, upper-left of the corner. Each is 280 × 120 px, square, thin border. Nearest corner of each note is 24 px outside the ring (ring radius at scale 2.2 is 499 px, so about 523 px from the corner). Stepped along the arc by about 130 px. Note 1 is nearest the top, note 3 nearest the left edge |
| Note text | Title 16 px semibold, body 14 px muted. Title swipes up first, body lines follow |

**Motion (scrubbed)**

| Time (screens) | What happens |
| --- | --- |
| 1.35 – 1.55 | Proof eyebrow and title lines come in (stagger 0.015 of progress per line) |
| 2.43 | Notes' boxes start appearing, 0.025 stagger of progress apart (0.11 screens) |
| 2.43 – 3.15 | Each note's title swipes up (0.4 of the note's window), then body lines |
| 3.15 – 4.50 | **Hold B.** Everything is still and finished |

Reveal times at the nominal speed: title 0.2 s, each note about 0.3 s, all notes done in about 0.7 s after the first note starts.

### 3.3 Challenge (02 / The challenge)

| Item | Position and look |
| --- | --- |
| Background | Page tone (white). The grey fades back out during the hand-off (first 0.72 screens) |
| Reticle | R2 top-right corner, 1240 px, opacity 0.50 |
| Eyebrow | Left aligned with the logo, 24 px below the header |
| Heading | Left, 16 px below the eyebrow, max 16 ch (about 560 px wide), 56 px |
| Lead | Left, 24 px below the heading, max 60 ch (about 520 px), 18 px |
| Cards | 4 cards, 300 × 200 px, 24 px gap between neighbours (pitch 224 px along the belt). A card's top-right corner follows a belt around R2. The belt radius is ring + 24 px = 478 px. At 1440 × 900, 3 cards fit on the belt at once (S = 3) |
| Card text | Number and category 12 px, title 20 px, one-sentence description, small link |

**Belt geometry.** One parameter `u` (in card pitches) places every card:

- `u` from −3 to 0: cards enter in order. Cards are parked one card height below the last slot and just outside the right edge. They rise diagonally into the belt through the right edge gate. Order of arrival: card 1 first.
- `u` stays at 0 during the intro hold.
- Each carousel step moves `u` by +1, so each card moves forward one slot and the first card leaves up and off under the header.

**Motion**

| Time (screens) | What happens |
| --- | --- |
| 4.50 – 5.22 | Hand-off first part. Proof content swipes up and out in the first 45% (0.45 screens). Challenge text swipes up into place from 35% (0.35 screens in, finishing at 1.0) |
| 5.00 – 5.50 | Cards rise into the belt. Card text reveals when the card is within one pitch of its final slot: title swipes up first, then the sentence lines (stagger 0.12 of the card's window) |
| 5.50 – 5.90 | Intro hold (0.4). Text is complete; first 3 cards are in place |
| 5.90 – 6.78 | Carousel. 4 steps of 0.22 screens each, one card per step, linear. Card speed = 224 px per 198 px of scroll (ratio about 1.13) |
| 6.78 | Last card has left the screen. No hold after it |

Reveal times: heading and lead about 0.35 s each at nominal speed; each card's text about 0.2 s.

### 3.4 Solution (03 / The solution)

| Item | Position and look |
| --- | --- |
| Background | Grey tone, fades in over the first 83% of the Challenge → Solution travel |
| Reticle | R3 top-left corner, 1240 px, opacity 0.50 |
| Eyebrow | **Top-right corner of the section:** right edge at 1.5 rem (24 px) from the screen's right edge, 24 px below the header. Always visible, same style as other eyebrows |
| Text block | **Right-aligned**, one block, right edge at 24 px from the screen's right edge (matches the header's right padding). Width 30% of the screen (about 432 px). Left edge at about 984 px, which is at least 24 px clear of the card column |
| Heading | 56 px, wraps to 3 or 4 lines, `text-align: right`, 72 px below the eyebrow |
| Lead | 24 px under the heading, max 34 ch, right aligned |
| Links | 24 px under the lead, one row, right aligned, 16 px gap, "For law enforcement ↗" and "For corporate security ↗" |
| Cards | 4 cards, 300 × 200 px, pitch 224 px. A card's top-left corner follows the belt around R3 (radius 478 px). The card column's right edge is at most 66% of the screen width (950 px). Enter through the **left** edge gate, rising diagonally from below-left |
| Card order | The belt mirrors Challenge. Card 1 first |
| Vertical position of the block | Centred in the space under the header and stays still during the pin |

The text block never moves sideways. Cards run on the left and the text sits alone on the right. The ring's right end at the top edge is at x = 454 px, so the block is 530 px clear of it.

**Motion**

| Time (screens) | What happens |
| --- | --- |
| 6.78 – 7.8 | Travel from Challenge. Eyebrow (0.06–0.24 of progress), heading words (0.14–0.24, stagger 0.008), lead (0.24–0.38), links (0.36–0.51) reveal. Cards enter through the left gate (`u` from −3 to 0) in the second half |
| about 7.8 – 8.1 | Lead-in hold (0.30) |
| about 8.1 – 9.0 | Carousel, 4 × 0.22 screens, linear |
| about 9.0 – 9.2 | Lead-out hold (0.20), then the pin releases |

### 3.5 How it works (04 / How it works)

| Item | Position and look |
| --- | --- |
| Background | Page tone (white), crossfaded from grey during the Solution → How it works travel |
| Reticle | R4 bottom-right corner, 1240 px, opacity 0.50 |
| Eyebrow | Left aligned with the logo, 24 px below the header |
| Heading | Left, max 48 rem (768 px), 48 px, 16 px below the eyebrow |
| Lead | Left, max 42 rem (672 px), 18 px, 24 px below the heading. Right edge at about 842 px |
| Steps | 3 cards in a row, container width 1100 px (starts at 170 px). Each 345 px wide with 32 px gaps, 220 px tall, opaque `#F2F2F2` fill, square corners. Row top is 72 px below the lead. The third card sits partly over the ring; the ring passes behind it |
| Step content | Number "01", "02", "03" in accent blue 14 px, title 22 px, body 15 px muted |
| Connector (recommended) | 2 px line behind the numbers, from the first number to the third. Grey, filling blue as steps light up |

**Motion**

| Time (screens) | What happens |
| --- | --- |
| 9.2 – 10.4 | Travel from Solution. Reticle moves R3 → R4. Eyebrow, heading, lead and the three step cards fade up with the standard reveal |
| 10.4 – 10.8 | Step 1 lights up at 0.40 of the hold timeline |
| 10.8 – 11.1 | Step 2 at 0.55 |
| 11.1 – 11.4 | Step 3 at 0.70. All three stay lit |

Lighting: the number and a 2 px top rule turn blue and the card fill becomes `accent-10`. Each takes 0.1 screens (0.1 s at nominal speed). Hold: about 1 screen.

### 3.6 Partners (05 / Contributors & partners)

| Item | Position and look |
| --- | --- |
| Background | Grey tone. Crossfades in as the reticle fades out |
| Reticle | R5. Fading from 0.50 to 0 while fixed at the bottom-right corner |
| Eyebrow | Left aligned, 24 px below the header |
| Heading | "TRUSTED CONTRIBUTORS & PARTNERS", uppercase, 40 px, left aligned, 16 px below the eyebrow |
| Caption | "Partners and contributors, not customers or deployments." 16 px muted, 16 px below the heading |
| Carousel stage | Full screen width, 96 px below the caption, height 300 px (card 120 × 1.25 boost + 96 px, rounded up). Vertical centre of the stage about 540 px |
| Focal point | Screen centre, x = 720 px |
| Centre-name caption | Centred, 24 px under the stage, 12 px small capitals |
| Pause button | Right aligned under the stage, 44 px high |
| Edge fades | 160 px gradient from the section tone to transparent on each side |

**Cylinder:** radius 662 px (0.46 × 1440), perspective 993 px, cards face-on, visible arc ±75°.

| Card position (angle from centre) | Screen x offset | Scale | Opacity | Size on screen |
| --- | --- | --- | --- | --- |
| 0° | 0 px | 1.25 (boost) | 1.0 | 300 × 150 px |
| ±15° | 171 px | about 1.06 | about 0.93 | about 254 × 127 px |
| ±30° | 331 px | about 0.97 | about 0.84 | about 233 × 116 px |
| ±45° | 468 px | about 0.88 | about 0.74 | about 211 × 106 px |
| ±60° | 573 px | about 0.79 | about 0.65 | about 190 × 95 px |
| ±75° | 640 px | 0.70 | 0.55 | 168 × 84 px |

Numbers in the middle rows are interpolated, so measure the real ones. The centre card is about 1.8 times the width of the edge card. Cards at ±75° and beyond fade out and wrap behind the edge fades, not in the middle of the screen. The nominal arc width on screen is about ±640 px, so the carousel fills the 1440 px screen.

**Motion**

| Time (screens) | What happens |
| --- | --- |
| 11.4 – 12.4 | Reticle fades (opacity 0.5 → 0, linear). Eyebrow, heading, caption reveal (standard timeline). Belt unrolls: starts turned 25° off centre at opacity 0, settles to 0° between hold timeline progress 0.30 and 0.70 |
| From the settled point on | Time-based rotation, right to left, 60 px per second at the centre (about 0.09 rad/s at R = 662 px). Same at 60, 120 and 144 Hz. One full lap of 14 cards takes about 42 s |
| Always | Pauses on hover, keyboard focus, the pause button, when off screen and when the tab is hidden. Resumes smoothly with no jump |

The rotation is measured in real seconds, not scroll. Scroll position only controls the entry reveal and the unroll.

### 3.7 Questions (06) and CTA

| Item | Position and look |
| --- | --- |
| Questions background | Page tone. Fades in from grey over the first 83% of the Partners → Questions boundary |
| Questions layout | Eyebrow and heading left (width 400 px), accordion on the right (width 640 px), 48 px gap on desktop. Items 72 px closed, divided by a 1 px line `#E3E3E3` |
| Questions motion | Standard reveal over about 0.7 screens: eyebrow, heading, then each item (stagger 0.05 of progress). Opening an item animates its height in 0.25 s with a standard ease (power2.out) |
| CTA background | Alt band `#F2F2F2` |
| CTA layout | Text left (max 640 px), buttons right-aligned and vertically centred on desktop, 96 px vertical padding |
| CTA motion | One reveal on the big block, 0.7 screens |
| Footer | Dark `#222226`, 4 columns |

## 4. Transitions in detail

Format for each: what moves, from where to where, in what order, how long, and what must stay put.

### T1. Hero → Proof (screens 0.54 – 3.15)

| Layer | Start | End | Window (pin 1 progress) | Easing |
| --- | --- | --- | --- | --- |
| Hero eyebrow | opacity 1, y 0 | opacity 0, y −32 px | 0.12 – 0.17 | Linear |
| Hero title words | opacity 1, y 0 | opacity 0, y −32 px | 0.14 – 0.26, stagger 0.015 | Linear |
| Hero promise and buttons | opacity 1, y 0 | opacity 0, y −32 px | 0.22 – 0.30 | Linear |
| Reticle position | R0 | R1 | 0.30 – 0.70 | Linear |
| Reticle size | 620 px | 1364 px | 0.30 – 0.70 | Linear |
| Reticle opacity | 1.0 | 0.55 | 0.30 – 0.70 | Linear |
| Grey background | 0 | 1 | 0.30 – 0.65 | Linear |
| Proof eyebrow, title | opacity 0 → 1, y +24 → 0 | | 0.30 – 0.45 | Linear |
| Proof note boxes | opacity 0 → 1, along the arc | | 0.54 + 0.025 × i | Linear |
| Proof note text | title, then body | | to 0.70 | Linear |

Stays put: header, reticle layer position in the DOM. Reverse: identical, in reverse order. Dead zones at 0–0.12 and 0.72–1.0.

### T2. Proof → Challenge hand-off (screens 4.50 – 5.50)

| Layer | Start → end | Window (of hand-off) |
| --- | --- | --- |
| Proof content | y 0 → −120 px, opacity 1 → 0 | 0 – 0.45 |
| Grey background | 1 → 0 | 0 – 0.72 |
| Reticle position | R1 → R2 (up the right edge) | 0 – 0.72 |
| Reticle scale | 2.2 → 2.0 | 0 – 0.72, eased |
| Reticle opacity | 0.55 → 0.50 | 0 – 0.72 |
| Challenge eyebrow, heading, lead | y +40 → 0, opacity 0 → 1 | 0.35 – 0.85 |
| Challenge cards | `u` −3 → 0, entering through the right gate | 0.5 – 1.0 |

The notes of Proof are gone before the Challenge heading begins (overlap time 0.10 screens at most). Header never moves.

### T3. Challenge → Solution (about screens 6.78 – 7.8)

| Layer | Start → end | Window |
| --- | --- | --- |
| Challenge text | Leaves with the stage as the pin ends (normal scroll) | First 0.4 screens |
| Reticle | R2 → R3 along the top edge, y fixed at header bottom | Whole travel, linear |
| Tone layer | White → grey | First 83% of the travel, linear |
| Solution eyebrow, heading, lead, links | Standard reveal timeline | 0 → 0.5 of the entry |
| Solution cards | `u` −3 → 0, entering through the left gate | Last 40% of the travel |

The reticle's travel and the tone fade finish about 0.17 of the travel before the cards finish entering, so the cards enter onto a settled reticle.

### T4. Solution → How it works (new; about screens 9.2 – 10.4)

| Layer | Start → end | Window |
| --- | --- | --- |
| Solution cards | The last card leaves the belt at the end of the carousel. No cards visible afterwards | Before the travel starts |
| Solution text block | Moves up with the page (normal scroll) | First 0.8 screens |
| Reticle leg 1 | R3 → (0, 900), down the left edge | 0 – 0.36 of the travel |
| Reticle leg 2 | (0, 900) → R4 (1440, 900), along the bottom | 0.36 – 1.0 |
| Tone layer | Grey → white | First 83% |
| How it works text and steps | Standard reveal | Entry 0 → 0.5, then 0.5 → 0.72 in the pin |

Constraint: during leg 1 the reticle passes behind the left of the screen, where the Solution cards have already gone, so nothing overlaps. During leg 2 the How it works heading is still faded (opacity under 0.3), so the ring never crosses readable text.

### T5. How it works → Partners (new; about screens 11.4 – 12.4)

| Layer | Start → end | Window |
| --- | --- | --- |
| Reticle opacity | 0.50 → 0 | From the end of the How it works hold until the Partners heading reaches the header, linear |
| Reticle `visibility` | visible → hidden | Set when opacity reaches 0, restored when above 0 |
| Tone layer | White → grey | First 83% of the boundary |
| Partners heading, caption | Standard reveal | Entry 0 → 0.5 |
| Carousel unroll | −25° → 0°, opacity 0 → 1 | Hold timeline 0.30 – 0.70 |

The reticle must be fully gone (0) before the carousel reaches full opacity, so the 3D cards never sit on top of a ring.

### T6. Partners → Questions → CTA

| Boundary | What moves | Time |
| --- | --- | --- |
| Partners → Questions | Tone grey → white (first 83% of travel). FAQ standard reveal. Carousel keeps rotating until it is off screen, then pauses | About 1 screen |
| Questions → CTA | Tone white → grey. CTA reveal | About 1 screen |
| CTA → footer | Normal scroll | None |

## 5. Speed and pace tables

### 5.1 Card speed (Challenge and Solution)

| Preset | Screens per card | Scroll per card at 900 px | Card pitch | Speed ratio | Time per card at 1 screen/s | Whole carousel (4 cards) |
| --- | --- | --- | --- | --- | --- | --- |
| `brisk` | 0.14 | 126 px | 224 px | 1.78 | 0.14 s | 0.56 screens |
| **`balanced`** | 0.22 | 198 px | 224 px | 1.13 | 0.22 s | 0.88 screens |
| `relaxed` | 0.35 | 315 px | 224 px | 0.71 | 0.35 s | 1.40 screens |

Speed ratio is above 1 when the card moves faster than the scroll. Close to 1 feels like the cards stick to the visitor's finger. Pick `balanced` as the default and review.

### 5.2 Reticle speed

| Travel | Distance | Scroll distance | Speed (px of reticle per px of scroll) |
| --- | --- | --- | --- |
| R0 → R1 | about 650 px | 1.8 screens (1620 px) | 0.4 |
| R1 → R2 | 828 px | 0.72 screens (648 px) | 1.28 |
| R2 → R3 | 1440 px | about 1.0 screen (900 px) | 1.6 |
| R3 → R4 | 2268 px | about 1.2 screens (1080 px) | 2.1 |

The leg R3 → R4 is the fastest, and the user has already said the reticle must not feel slow at the boundaries. If 2.1 reads as too fast, lengthen the travel to 1.5 screens. Do not slow the Challenge → Solution leg below 1.6.

### 5.3 Text reveal times

| Element | Window (hold timeline progress) | Scroll distance (about) | Time at 1 screen/s |
| --- | --- | --- | --- |
| Eyebrow | 0.06 – 0.24 | 0.18 × entry travel | 0.2 s |
| Heading words | 0.14 – 0.24, stagger 0.008 | 0.1 × entry travel | 0.15 s |
| Lead | 0.24 – 0.38 | 0.14 × entry travel | 0.15 s |
| Large blocks | 0.36 – 0.56, stagger 0.02 | 0.2 × entry travel | 0.25 s |
| Small items | 0.36 – 0.51 | 0.15 × entry travel | 0.15 s |
| Card title | First 40% of the card's last pitch | 90 px | 0.1 s |
| Card body lines | Next 60%, stagger 0.12 | 135 px | 0.15 s |

The whole reveal from first text to last text is about 0.5 s at the nominal speed. At a slow 0.25 screens per second it is 2 s, which is still fine.

## 6. Checklist for the agent building it

1. Put every number above in one config object per section. Do not scatter them.
2. Keep all lengths in screens. Add a unit test that checks the sum of the phases.
3. Add the reticle stops R4 and R5. Remove the old "leaves with the page and hides before section 04" code from `glueReticle`.
4. Right-align the Solution block and move its eyebrow to the top-right corner.
5. Build the Partners improvements (centre outline, caption, unroll, pause control).
6. Test at 1440 × 900 and 1840 × 1020, forward and in reverse, at 3 scroll speeds (0.25, 1 and 3 screens per second).
7. Measure frame rate and the card speed ratio, and write the results next to the table in section 5.

## 7. Items that are estimates

These numbers were derived from code constants or from the recordings and should be re-measured: the reticle's centre in the hero, the header height, the Partners edge sizes in the middle rows of the table, and every screen position in section 1.
