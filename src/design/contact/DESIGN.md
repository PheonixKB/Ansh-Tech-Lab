---
version: alpha
name: Ansh Tech Labs — Contact
description: Contact / Request a Demo page — form UI state and contact details.
colors: {}
typography: {}
rounded: {}
spacing: {}
components:
  hero:
    eyebrow: "01 / GET IN TOUCH"
    headline: ["Have a question?"]
    sub: "Fill in the form below or email us directly."
    cta: "Request a Demo"
    cta_variant: primary
  demo-form:
    - type: demo-form
      title: "Request a Demo"
      eyebrow: "01 / DEMO REQUEST"
      fields: [name, email, company, message]
      submit: "coming-soon"
      spam-protection: "reCAPTCHA v3 disabled until form provider approved"
  footer:
    show: privacy-link, about-links, contact-details
---

## Overview

Contact page with demo request form and contact details. Form submission is disconnected until a form provider is approved by admins.

## Colors

No overrides.

## Typography

No overrides.

## Layout

Hero at top, form centered below, footer with links and details below.

## Components

`hero` — page headline with primary CTA. `demo-form` — disconnected form with fields name/email/company/message; submit disabled or "coming soon". `footer` — 4-column layout: brand + tagline, Solutions (4 links), Company (About, Contact, Request a Demo, Privacy), Our focus.

## Do's and Don'ts

- Do keep CSP `form-action 'none'` until form provider is approved.
- Don't enable form submission without admin approval.
- Do use `muted` not `faint` for form labels.
