# 08 CTA and footer

Uses `00 Shared Tokens and Screen Sizes.md`. The last call to action, then the dark footer.

## 1. Purpose and copy

| Element | Text |
| --- | --- |
| Eyebrow | Start a conversation |
| Heading | Bring clarity to your next investigation. |
| Body | Talk to our team about your evidence workflow, intelligence needs and the right solution for your organization. |
| Primary button | Request a Demo ↗ |
| Secondary button | Or Contact Us |

Rules: no form on the home page, no email address shown in the repository's source (the contact form recipients are never committed), and no promise of a response time.

## 2. What changes by screen size

| | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Layout | Text left, buttons right | Same | Same | Text, then buttons below (left aligned) | Text, then full-width buttons |
| Mode | Normal scroll with reveal | Same | Same | Same | Fallback reveal |
| Pin | No | No | No | No | No |

## 3. Layout and positions (CTA)

| Item | XL | L | M | T | S |
| --- | --- | --- | --- | --- | --- |
| Band | Full width, `alt` background | | | | |
| Band padding (top and bottom) | 120 | 96 | 88 | 72 | 56 |
| Text column | 700 wide | 640 | 560 | 100% | 100% |
| Buttons column | Right aligned in the container, vertically centred against the text | | | | Below, full width |
| Gap between text and buttons | 80 | 60 | 48 | 32 (vertical) | 24 (vertical) |
| Eyebrow to heading | 16 | 16 | 16 | 14 | 12 |
| Heading to body | 20 | 20 | 20 | 16 | 16 |

At L: text spans x = 170–810, buttons stack on the right, right edge at x = 1270, 16 px apart (stacked vertically, each 220 px wide). On T and S, buttons sit below the body, 28 px under it.

## 4. Type and colour (CTA)

| Item | Size | Colour |
| --- | --- | --- |
| Eyebrow | Eyebrow | `accent-text` |
| Heading | H2 (M and below one step smaller) | `primary` |
| Body | Lead | `muted` (never `secondary` on the grey band) |
| Buttons | As in section 5 of the shared file | |

The band has a 1 px `line` rule at the top (a visible boundary with the white Questions section). No accent colour fills.

## 5. Footer (dark)

| Item | XL / L | M | T | S |
| --- | --- | --- | --- | --- |
| Background | `footer` `#222226` | | | |
| Layout | 4 columns plus a bottom row | 4 columns | 2 × 2 columns | 1 column, accordion not needed |
| Padding top | 80 | 72 | 56 | 48 |
| Column gap | 48 | 40 | 32 | 32 |
| Column 1 | Logo (white), one-line description, 14 px, `#C9C9CE`, max 32 ch | | | |
| Column 2 | Solutions links (the four tools) | | | |
| Column 3 | Company links (About, Contact, Request a demo) | | | |
| Column 4 | Legal links (Privacy, Security) | | | |
| Bottom row | Copyright left, "Ansh Tech Labs Pvt. Ltd." and year, 13 px `#C9C9CE`, 1 px top rule `#3F3F44`, padding top 24 | | | |

- Footer text on dark: headings 14 px 600 white, links 14 px `#C9C9CE`, hover white with underline, 0.15 s.
- Link tap targets at least 44 px high on T and S (padding 12 px).
- No newsletter form, no social icons that go to unapproved accounts.

## 6. Background image

None. No reticle in the CTA or footer. There are no decorative graphics here.

## 7. Entry animation

**Staged sizes:** the standard reveal over the boundary from Questions, about 0.7 screens.

| Layer | Window | Motion |
| --- | --- | --- |
| Tone | First 83% of the Questions → CTA boundary | White → grey |
| Eyebrow | 0.06 – 0.24 | Up 28 px, 0 → 1 |
| Heading words | 0.14 – 0.24 | Up 32 px |
| Body | 0.24 – 0.38 | Up 24 px |
| Buttons (the large block) | 0.36 – 0.56 | Up 40 px, 0 → 1 |

The CTA's heading sits inside one large block that carries the reveal, so nothing waits for a second timeline.

**S and reduced motion:** fade up 24 px, 0.5 s, stagger 0.08 s.

The footer has no reveal. It is visible as it scrolls in.

## 8. Exit animation

None. It is the end of the page.

## 9. Hover, focus and states

- Primary button: fill `#2F86E8`, arrow moves 3 px, 0.15 s.
- Secondary button: fill `primary`, white text.
- Focus: 2 px `accent-text` outline. On the footer's dark background the outline is white, 2 px.
- Pressed: 1 px downward shift.

## 10. Reduced motion and no JavaScript

No reveal, no motion. All content visible and all links work.

## 11. Accessibility

- Heading is an `h2`. The footer uses `nav` landmarks with labels ("Solutions", "Company", "Legal").
- Contrast on the dark footer at least 4.5:1 (`#C9C9CE` on `#222226` is 9.8:1).
- Link text must be unique and descriptive.

## 12. Checks

- The buttons are the largest touch targets on S (full width, 48 px high).
- No horizontal scroll at 360 px.
- The footer's last row never overlaps the CTA band.
