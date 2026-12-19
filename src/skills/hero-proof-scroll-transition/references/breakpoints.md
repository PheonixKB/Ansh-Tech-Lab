# Breakpoints

This skill uses `gsap.matchMedia()` with three condition groups:

1. **Full transition:** `(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)`
   - Enables the complete reticle scale/travel, hero text parallax, and proof section reveals

2. **Fallback queries** (implicit in the code): reduced motion or viewports narrower/shorter than the full transition breakpoints fall back to plain flow

## When to apply each

- Use the full transition query when the stage wrapper (`data-hero-stage`) and all proof section targets are present
- Fallback to plain page flow when any target is missing or viewport is too small

## MatchMedia structure

```js
const mm = gsap.matchMedia();
mm.add(
  "(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)",
  () => {
    // full transition setup
  },
);
```

### Reduced motion fallback

- If `(prefers-reduced-motion: no-preference)` is false, the entire matchMedia callback is skipped
- Page flows normally: hero, then proof section, reticle stays in hero position
- No CSS `hidden` start states — everything is visible in normal flow without JS
