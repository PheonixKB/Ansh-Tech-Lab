---
version: alpha
name: Ansh Tech Labs — Solutions Overview
description: Overview page listing all four products with audience filtering.
colors: {}
typography: {}
rounded: {}
spacing: {}
components:
  filter-bar:
    tags:
      [
        "OSINT PLATFORM",
        "UAV FORENSICS",
        "FIELD BIOMETRICS",
        "CUSTOM INTELLIGENCE",
      ]
    selected: "all"
  grid:
    columns: 4
    below_md: 1
    items: [strotpragna, dronlyzer, fingerprint-kit, lea-solutions]
  cta:
    text: "Explore all solutions"
    href: "/solutions/"
---

## Overview

Listing of all four products with audience-side filtering. Grid collapses from 4-up at lg to 2-up at md to 1-up below md.

## Colors

No overrides.

## Typography

No overrides.

## Layout

Filter bar at top, grid below, CTA below grid.

## Components

`filter-bar` — tag filter pills. `grid` — responsive card grid. `cta` — primary button linking to solutions detail pages.

## Do's and Don'ts

- Do keep grid at 4 columns on xl, 2 on md, 1 below md.
- Don't use `faint` on any text; use `muted` instead.
