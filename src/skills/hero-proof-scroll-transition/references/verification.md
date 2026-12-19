# Verification

Run these checks after implementing the transition:

## Build and type checks

```bash
npx astro check
```

- Should report 0 errors, 0 warnings

```bash
npm run build
```

- Should build 10 pages successfully (font issues are pre-existing environment problems, not related to this skill)

## Manual verification checklist

- [ ] At 1920px: reticle visible in hero at scroll 0, scales and travels to bottom-right corner, proof section emerges correctly
- [ ] At 1280px: same behavior, scaled appropriately
- [ ] At 768px: scale 1→1.6 maximum, reticle opacity ≤0.2, no horizontal scrollbar
- [ ] At 360px: same as 768px, no horizontal scroll
- [ ] Scroll down: timeline plays forward, all phases in order
- [ ] Scroll up: timeline reverses cleanly via scrub — no jump, no flash, no replay glitch
- [ ] Reduced motion (OS setting or `prefers-reduced-motion: no-preference` false): plain flow, reticle in hero, all text visible
- [ ] No CSP violations in browser console on built site
- [ ] Keyboard-only walkthrough works
- [ ] Lighthouse ≥ 95 on all four categories (mobile) for changed pages

## Playwright tests

```bash
npx playwright test
```

- Should pass (any failures related to heading count or 360px horizontal scroll are pre-existing and unrelated to this transition)

## Post-run tuning

- If reticle doesn't land precisely on the corner at 1920/1280/768, adjust the `x: '+=220'` and `y: '+=160'` values in the timeline and re-verify
- Reticle opacity 0.55 is a starting point — adjust if contrast falls below 4.5:1 on your specific palette
