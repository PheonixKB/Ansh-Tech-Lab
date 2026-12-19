// ============================================================
// Animation Utilities — Pure helper functions
// ============================================================

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollSmoother } from "gsap/ScrollSmoother";

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger, SplitText, ScrollToPlugin, ScrollSmoother);

// ------------------------------------------------------------
// CSS Custom Property Helpers
// ------------------------------------------------------------
export const cssNumber = (
  name: string,
  fallback: number
): number => {
  const cssVars = getComputedStyle(document.documentElement);
  const value = Number.parseFloat(cssVars.getPropertyValue(name));
  return Number.isFinite(value) && value !== 0 ? value : fallback;
};

// Snap a CSS pixel value to whole device pixels
export const snapPx = (value: number): number => {
  const dpr = window.devicePixelRatio || 1;
  return Math.round(value * dpr) / dpr;
};

// Clamp value between 0 and 1
export const clamp01 = (value: number): number => gsap.utils.clamp(0, 1, value);

// ------------------------------------------------------------
// Scroll/Resize Helpers
// ------------------------------------------------------------
export const registerRefresh = (): (() => void) => {
  let active = true;
  const refresh = () => ScrollTrigger.refresh();

  window.addEventListener("resize", refresh);
  document.fonts.ready.then(() => {
    if (active) refresh();
  });

  return () => {
    active = false;
    window.removeEventListener("resize", refresh);
  };
};

// ------------------------------------------------------------
// DOM Measurement Helpers
// ------------------------------------------------------------
export const measureDocTop = (el: HTMLElement): number => {
  const spacer = el.parentElement?.classList.contains("pin-spacer")
    ? el.parentElement
    : el;
  return spacer.offsetTop;
};

// Get content height with min-height temporarily removed
export const contentHeightOf = (el: HTMLElement): number => {
  const previous = el.style.minHeight;
  el.style.minHeight = "0px";
  const height = el.offsetHeight;
  el.style.minHeight = previous;
  return height;
};

// ------------------------------------------------------------
// Corner Point Calculation
// ------------------------------------------------------------
export type CornerName = "bottom-right" | "bottom-left" | "top-right" | "top-left";

export const cornerPoint = (
  corner: CornerName,
  headerHeight: number
): { x: number; y: number } => ({
  x: corner.endsWith("right")
    ? document.documentElement.clientWidth || window.innerWidth
    : 0,
  y: corner.startsWith("bottom") ? window.innerHeight : headerHeight,
});

// ------------------------------------------------------------
// Viewport Helpers
// ------------------------------------------------------------
export const getVW = (): number =>
  document.documentElement.clientWidth || window.innerWidth;

export const getVH = (): number => window.innerHeight;

// ------------------------------------------------------------
// SplitText Helpers
// ------------------------------------------------------------
export interface LineReveal {
  anim: gsap.core.Timeline | null;
}

export const noLineReveal: LineReveal = { anim: null };

export const makeLineReveal = (
  el: HTMLElement,
  ariaAuto: boolean
): LineReveal => {
  const reveal: LineReveal = { anim: null };
  SplitText.create(el, {
    type: "lines",
    mask: "lines",
    aria: ariaAuto ? "auto" : "none",
    autoSplit: true,
    onSplit(self) {
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(
        self.lines as HTMLElement[],
        { yPercent: 115, autoAlpha: 0 },
        {
          yPercent: 0,
          autoAlpha: 1,
          duration: 0.6,
          ease: "none",
          stagger: 0.1,
        },
        0,
      );
      reveal.anim = tl;
      return tl;
    },
  });
  return reveal;
};

// ------------------------------------------------------------
// Timeline Rendering Helpers
// ------------------------------------------------------------
export const targetsInclude = (
  child: gsap.core.Tween,
  set: Set<HTMLElement>
): boolean => child.targets().some((target) => set.has(target as HTMLElement));

// Render a timeline at an exact progress by setting every tween explicitly
export const renderTimelineAt = (
  timeline: gsap.core.Timeline,
  progress: number,
  skip?: (child: gsap.core.Tween) => boolean,
  skipTag = ""
): void => {
  const time = progress * timeline.duration();
  timeline.getChildren().forEach((child) => {
    if (!(child instanceof gsap.core.Tween)) return;
    if (skip?.(child)) return;
    const duration = child.duration();
    if (duration === 0) return;
    const tweenProgress = gsap.utils.clamp(
      0,
      1,
      (time - child.startTime()) / duration
    );
    // Step via opposite extreme first to guarantee re-render
    child.progress(tweenProgress === 0 ? 1 : 0, true);
    child.progress(tweenProgress, true);
  });
  if (!skip) timeline.progress(progress, true);
};