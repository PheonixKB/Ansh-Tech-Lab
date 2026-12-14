---
version: alpha
name: Ansh Tech Labs — Home
description: Home page — first impression for LEA and corporate security visitors.
colors: {}
typography: {}
rounded: {}
spacing: {}
components:
  hero:
    eyebrow: "01 / WHO WE SERVE"
    headline: ["Surface the signals.", "Connect the intelligence."]
    sub: "An OSINT platform for deep web monitoring and correlation."
    cta: "Request a Demo"
    cta_variant: primary
  showcase:
    - type: audience-grid
      title: "Our Solutions"
      cards: [strotpragna, dronlyzer, fingerprint-kit, lea-solutions]
  footer:
    variant: dark
---

## Overview

First impression for law-enforcement and corporate security visitors. Four solution cards arranged 4-up below md, collapsing to 2-up at md and 1-up below.

## Colors

No overrides — all tokens reference the global palette via `{colors.x}`.

## Typography

No overrides — all tokens reference the global palette via `{fontFamily}` etc.

## Layout

Hero is plain white background with centered headline. Showcase section uses audience-grid component with 4-up grid below md. Footer is dark with light text.

## Components

`hero` — wraps the page headline + CTA button. `showcase` — audience-grid with 4 cards. `footer` — dark footer with 4-column layout.

## Do's and Don'ts

- Do use `{colors.accent}` for the CTA button fill.
- Don't add shadows or rounded corners anywhere.
