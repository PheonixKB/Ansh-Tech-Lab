# Fallback Behaviors

## Reduced motion

- If `(prefers-reduced-motion: no-preference)` is false, skip the entire matchMedia callback
- Page flows in normal order: hero section, then proof section
- Reticle stays in its original hero position (right side desktop, top-centre mobile)
- All text remains fully visible — no CSS `hidden` start states
- No scroll animation occurs

## Mobile < 768px

- Scale: 1 → 1.6 maximum (vs. 1 → 2.4 on desktop)
- Reticle opacity end: ≤ 0.2 (vs. 0.55 on desktop)
- `overflow: hidden` on `.hero-stage` to prevent horizontal scrollbar
- No horizontal scrollbar at any viewport
- Reticle stays clipped by hero's overflow

## No JavaScript / gracefully enhanced

- Without JS, or if matchMedia query doesn't match:
  - Page is plain normal flow
  - Hero section followed by proof section
  - Reticle is a still drawing in the hero (from existing `.hero-scope-bg` CSS)
  - No layout shift, no animation
  - All content fully visible

## Contrast safety

- Reticle opacity never drops below 0.25 in any fallback
- Text above reticle always meets 4.5:1 WCAG AA contrast
- Colours use existing token palette, no hard-coded hex values
