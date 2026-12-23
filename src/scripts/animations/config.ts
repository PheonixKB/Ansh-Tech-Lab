import { gsap } from "gsap";

export const EASE = "power2.out";
export const stageQuery =
  "(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
export const fallbackQuery =
  "(max-width: 767px) and (prefers-reduced-motion: no-preference), (max-height: 639px) and (prefers-reduced-motion: no-preference)";

export const PACE_PRESETS = {
  brisk: { step: 0.14, intro: 0.3, leadIn: 0.2, leadOut: 0.15 },
  balanced: { step: 0.22, intro: 0.4, leadIn: 0.3, leadOut: 0.2 },
  relaxed: { step: 0.35, intro: 0.6, leadIn: 0.45, leadOut: 0.3 },
} as const;

export type PaceName = keyof typeof PACE_PRESETS;

export const DEFAULT_PACE: PaceName = "balanced";

export const SECTION_HOLD_END = "+=100%";
export const BASE_PIN_VH = 4.5;
export const HANDOFF_VH = 1;
export const FADE_SHARE = 0.35 / 0.42;
export const FADE_EASE = (t: number) => t;
export const PROOF_CORNER = "bottom-right";
export type CornerName =
  "bottom-right" | "bottom-left" | "top-right" | "top-left";
export const MIN_CARDS_WIDTH = 320;

export function resolvePace(): PaceName {
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(window.location.search).get("pace");
    if (q && q in PACE_PRESETS) return q as PaceName;
  }
  return DEFAULT_PACE;
}

export function readCssNumber(
  cssVars: CSSStyleDeclaration,
  name: string,
  fallback: number,
): number {
  const value = Number.parseFloat(cssVars.getPropertyValue(name));
  return Number.isFinite(value) && value !== 0 ? value : fallback;
}

export function snapPx(value: number): number {
  const dpr = window.devicePixelRatio || 1;
  return Math.round(value * dpr) / dpr;
}

export function clamp01(value: number): number {
  return gsap.utils.clamp(0, 1, value);
}

export function cornerPoint(metrics: {
  headerHeight: number;
}): Record<CornerName, { x: number; y: number }> {
  const mk = (corner: CornerName) => ({
    x: corner.endsWith("right")
      ? document.documentElement.clientWidth || window.innerWidth
      : 0,
    y: corner.startsWith("bottom") ? window.innerHeight : metrics.headerHeight,
  });
  return {
    "bottom-right": mk("bottom-right"),
    "bottom-left": mk("bottom-left"),
    "top-right": mk("top-right"),
    "top-left": mk("top-left"),
  };
}

export function stageLandmarks(start: number, introVh: number) {
  const vh = window.innerHeight;
  const handoffStart = start + BASE_PIN_VH * vh;
  const handoffEnd = handoffStart + HANDOFF_VH * vh;
  const introEnd = handoffEnd + introVh * vh;
  return { vh, handoffStart, handoffEnd, introEnd };
}

export function handoffProgressAt(
  start: number,
  y: number,
  introVh: number,
): number {
  const lm = stageLandmarks(start, introVh);
  if (y < lm.handoffStart) return 0;
  if (y < lm.handoffEnd) {
    return ((y - lm.handoffStart) / (HANDOFF_VH * lm.vh)) * 0.72;
  }
  return 0.72 + clamp01((y - lm.handoffEnd) / (introVh * lm.vh)) * 0.28;
}
