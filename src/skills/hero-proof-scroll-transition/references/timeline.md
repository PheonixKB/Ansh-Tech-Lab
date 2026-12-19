# Timeline Structure

This skill implements one scrubbed GSAP timeline with the following phases:

## Phase 1 (0–25% of scroll): Hero text fade/slide

- `eyebrow`: fades out, drifts up (slowest speed)
- `h1`: fades out, drifts up
- `lead`: fades out, drifts up
- `buttons`: fades out, drifts up fastest (speed 0.8 factor)
- Reticle stays in place during this phase

## Phase 2 (25–90% of scroll): Reticle travel + proof emergence

- Reticle scales from 1 → 2.4
- Reticle travels along smooth path to bottom-right corner centre
  - x: `+=220` (tuned after running at 1920/1280/768)
  - y: `+=160` (tuned after running at 1920/1280/768)
- Proof grey background (`data-proof-bg`): fades from 0 → 1 opacity
- H2 heading (`data-proof-heading`): reveals word-by-word
  - Uses SplitText to split into words
  - y: `+=40` → 0, autoAlpha: 0 → 1
  - stagger: 0.15 per word
- Cards (`data-proof-card`): stagger y+40 → 0, opacity 0 → 1
  - stagger: 0.15 per card
  - ease: `power2.out`

## Pin and scrub

- `scrollTrigger.scrub: 0.8` — enables smooth reverse on scroll-up
- `pin: stage` — stage wrapper is pinned during transition
- `invalidateOnRefresh: true` — recalculates positions on font load/resize
- `anticipatePin: 1` — starts pin buffering early for smoothness

## Contrast guarantee

- Reticle final opacity of 0.55 ensures muted text above 4.5:1 contrast
- Colours use existing tokens: `--color-accent: #449cf8`, `--color-on-accent: #222226`, `--color-alt: #f2f2f2`, `--color-muted: #3f3f44`
