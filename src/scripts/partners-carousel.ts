// 3D cylinder partners carousel: pure position maths + ticker.
// Cards sit on the outside of a vertical cylinder seen from the front.
// The centre card is largest/opaque/face-on; chips away from centre
// shrink, fade and rotateY away. Auto-rotates right to left.
// No DOM access inside the frame loop; all layout values cached once.

export interface CylConfig {
  radius: number; // R = 0.46 * viewport width (px)
  thetaMax: number; // max visible angle (radians)
  deltaTheta: number; // angular step between adjacent cards (radians)
  nCards: number; // total cards on the belt
  cardWidth: number; // face-on card width (px)
  gap: number; // gap between cards (px)
  scaleCenter: number; // scale at centre (before boost)
  scaleEdge: number; // scale at thetaMax
  opacityCenter: number; // opacity at centre
  opacityEdge: number; // opacity at thetaMax
  boost: number; // extra scale boost at centre (1.0 = none)
  perspective: number; // P = 1.5 * R (px)
}

export interface CardState {
  index: number;
  theta: number; // radians, 0 at centre
  x: number; // translate3d x (px)
  z: number; // translate3d z (px)
  scale: number; // CSS scale
  opacity: number; // CSS opacity
  rotateY: number; // degrees
  visible: boolean;
}

// -------------------------------------------------------------------
// Pure position maths. No DOM access.
// -------------------------------------------------------------------
export function cardState(
  index: number,
  phi: number,
  cfg: CylConfig,
): CardState {
  const {
    radius,
    thetaMax,
    deltaTheta,
    nCards,
    scaleCenter,
    scaleEdge,
    opacityCenter,
    opacityEdge,
    boost,
  } = cfg;

  // Raw angle on the cylinder belt.
  let theta = index * deltaTheta + phi;

  // Wrap into [-n*deltaTheta/2, +n*deltaTheta/2) so the belt is endless.
  const beltWidth = nCards * deltaTheta;
  const halfBelt = beltWidth / 2;
  theta =
    ((((theta + halfBelt) % beltWidth) + beltWidth) % beltWidth) - halfBelt;

  // Hidden once past the visible arc. Cards at |theta| > thetaMax are
  // hidden to prevent them from shrinking below the edge scale.
  const visible = Math.abs(theta) <= thetaMax;
  if (!visible) {
    return {
      index,
      theta,
      x: 0,
      z: 0,
      scale: 0,
      opacity: 0,
      rotateY: 0,
      visible: false,
    };
  }

  // Normalised distance from centre: 0 at centre, 1 at thetaMax.
  const t = Math.abs(theta) / thetaMax;

  // Cylinder position: centre card at z=0, others recede.
  const x = radius * Math.sin(theta);
  const z = radius * (Math.cos(theta) - 1);

  // Scale: interpolate edge->centre, then apply extra boost at centre.
  const baseScale = scaleEdge + (scaleCenter - scaleEdge) * (1 - t);
  const scaleBoost = 1 + (boost - 1) * (1 - t);
  const scale = baseScale * scaleBoost;

  // Opacity: interpolate edge->centre. Floor at 0.45.
  const opacity = Math.max(
    0.45,
    opacityEdge + (opacityCenter - opacityEdge) * (1 - t),
  );

  // rotateY: 0 (cards face the viewer, no rotation).
  const rotateY = 0;

  return { index, theta, x, z, scale, opacity, rotateY, visible: true };
}

// -------------------------------------------------------------------
// Default configs (desktop and mobile).
// -------------------------------------------------------------------
export function desktopConfig(viewportW: number): CylConfig {
  const R = 0.46 * viewportW;
  const cardWidth = 240;
  const gap = 8;
  const deltaTheta = (cardWidth + gap) / R;
  return {
    radius: R,
    thetaMax: (75 * Math.PI) / 180,
    deltaTheta,
    nCards: 14,
    cardWidth,
    gap,
    scaleCenter: 1.0,
    scaleEdge: 0.7,
    opacityCenter: 1.0,
    opacityEdge: 0.55,
    boost: 1.25,
    perspective: 1.5 * R,
  };
}

export function mobileConfig(viewportW: number): CylConfig {
  const R = 0.6 * viewportW;
  const cardWidth = 180;
  const gap = 32;
  const deltaTheta = (cardWidth + gap) / R;
  return {
    radius: R,
    thetaMax: (60 * Math.PI) / 180,
    deltaTheta,
    nCards: 14,
    cardWidth,
    gap,
    scaleCenter: 1.0,
    scaleEdge: 0.7,
    opacityCenter: 1.0,
    opacityEdge: 0.55,
    boost: 1.25,
    perspective: 1.5 * R,
  };
}

// -------------------------------------------------------------------
// Auto-rotation speed: arc speed at centre ~50-70 px/s.
// omega = speed / radius (rad/s). phi decreases over time.
// -------------------------------------------------------------------
export const ARC_SPEED_PX_S = 60; // px/s along the arc at the centre

// -------------------------------------------------------------------
// Snap helper (keeps 1px borders crisp).
// -------------------------------------------------------------------
export function snapPx(value: number): number {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  return Math.round(value * dpr) / dpr;
}

// -------------------------------------------------------------------
// Ticker controller. Call init() once after DOM is ready.
// -------------------------------------------------------------------
export interface CarouselAPI {
  pause: () => void;
  resume: () => void;
  toggle: () => boolean;
  isPaused: () => boolean;
  update: () => void;
  destroy: () => void;
  readonly config: CylConfig;
}

export function initCarousel(
  track: HTMLElement,
  cards: HTMLElement[],
  getConfig: () => CylConfig,
  onUpdate?: (states: CardState[]) => void,
): CarouselAPI {
  let phi = 0;
  let rafId = 0;
  let last = performance.now();
  let paused = false;
  let animating = true;

  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    if (!paused && animating && document.visibilityState !== "hidden") {
      // phi decreases => cards move right to left.
      const omega = ARC_SPEED_PX_S / getConfig().radius;
      phi -= omega * dt;
      apply();
    }
    rafId = requestAnimationFrame(tick);
  };

  const apply = () => {
    const cfg = getConfig();
    const states: CardState[] = [];
    for (let i = 0; i < cards.length; i++) {
      states.push(cardState(i, phi, cfg));
    }
    if (onUpdate) onUpdate(states);
  };

  // Start.
  last = performance.now();
  apply();
  rafId = requestAnimationFrame(tick);

  return {
    pause: () => {
      paused = true;
    },
    resume: () => {
      paused = false;
    },
    toggle: () => {
      paused = !paused;
      return paused;
    },
    isPaused: () => paused,
    update: () => apply(),
    destroy: () => {
      cancelAnimationFrame(rafId);
      animating = false;
    },
    get config() {
      return getConfig();
    },
  };
}
