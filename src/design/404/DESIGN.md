---
version: alpha
name: Ansh Tech Labs — 404
description: Not-found page — friendly error state.
colors: {}
typography: {}
rounded: {}
spacing: {}
components:
  hero:
    eyebrow: "0404"
    headline: ["Page not found"]
    sub: "The page you're looking for doesn't exist. Go back home."
    cta: "Return home"
    cta_variant: secondary
  illustration:
    alt: "Conceptual workflow illustration, placeholder"
    svg: "/images/og-default.png"
---

## Overview

Friendly 404 page when a visitor lands on a broken link. Includes a "Return home" CTA.

## Colors

No overrides.

## Typography

No overrides.

## Layout

Centered illustration + headline + sub text + CTA button below.

## Components

`hero` — 404 headline + secondary CTA. `illustration` — placeholder SVG/alt text.

## Do's and Don'ts

- Do keep the page minimal: no navigation, no footer links, no noise.
- Don't add external requests (CSP violation risk).
