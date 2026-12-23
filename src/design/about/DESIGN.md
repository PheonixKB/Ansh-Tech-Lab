---
version: alpha
name: Ansh Tech Labs — About
description: About page — company focus, credibility, and contact request.
colors: {}
typography: {}
rounded: {}
spacing: {}
components:
  hero:
    eyebrow: "01 / COMPANY"
    headline: ["Precision in Data", "Clarity in Evidence"]
    sub: "We build forensic intelligence tools for law-enforcement and corporate security."
    cta: "Request a Demo"
    cta_variant: primary
  about-blocks:
    - title: "Our Focus"
      body: "Intelligence tools for investigators and security teams."
    - title: "Our Method"
      body: "Collect, correlate, analyze."
    - title: "Our Commitment"
      body: "No invented stats, no case data, no unverifiable claims."
  cta:
    text: "Request a Demo"
    variant: primary
---

## Overview

Company credibility page for two audiences: law-enforcement agencies and corporate security teams. Ends with a "Request a Demo" CTA.

## Colors

No overrides.

## Typography

No overrides.

## Layout

Hero with headline + CTA. Three about-blocks stacked vertically. CTA below.

## Components

`hero` — page headline with primary CTA. `about-blocks` — three-column layout below md, 1-column below md. `cta` — primary button.

## Do's and Don'ts

- Do respect reduced-motion: hero fades in, no transitions on collapse.
- Don't use `faint` anywhere; use `muted` instead.
