// 3D cylinder partners carousel: pure position maths + ticker.
// Cards sit on the outside of a vertical cylinder seen from the front.
// The belt covers the full circle (N tiles, step = 2PI / N) so there is
// always a complete ring. Angles wrap into [-PI, PI) so phi never
// accumulates. Auto-rotates right to left, time based.
// No DOM access inside the frame loop; all layout values cached once.

export interface CylConfig {
  radius: number; // R (px)
  thetaMax: number; // max visible angle (radians)
  deltaTheta: number; // angular step between adjacent cards (radians) = 2PI / N
  nCards: number; // total cards on the belt (N)
  cardWidth: number; // face-on card width (px)
  gap: number; // gap between cards (px)
  scaleCenter: number; // base scale at centre (before boost)
  scaleEdge: number; // base scale at thetaMax
  opacityCenter: number; // opacity at centre
  opacityEdge: number; // opacity at thetaMax
  boost: number; // extra scale boost at centre (1.0 = none)
  perspective: number; // P = 1.5 * R (px)
  arcSpeedPxS: number; // px/s along the arc at the centre
}

export interface CardState {
  index: number;
  theta: number; // radians, 0 at centre, wrapped to [-PI, PI)
  x: number; // translate3d x (px)
  z: number; // translate3d z (px)
  scale: number; // CSS scale
  opacity: number; // CSS opacity
  rotateY: number; // degrees (always 0)
  visible: boolean;
  isCenter: boolean; // within +/- step/2 of 0
}

// Wrap angle to [-PI, PI).
function wrapPI(a: number): number {
  return (
    ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI
  );
}

// -------------------------------------------------------------------
// Pure position maths. No DOM access.
// -------------------------------------------------------------------
export function cardState(
  index: number,
  phi: number,
  cfg: CylConfig,
): CardState {
  // Angle on the cylinder belt: theta = i * step - phi, wrapped to [-PI, PI).
  const theta = wrapPI(index * cfg.deltaTheta - phi);

  // Centre tile: within +/- step/2 of zero.
  const isCenter = Math.abs(theta) <= cfg.deltaTheta / 2;

  // Hidden once past the visible arc.
  const visible = Math.abs(theta) <= cfg.thetaMax;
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
      isCenter: false,
    };
  }

  // Normalised distance from centre: 0 at centre, 1 at thetaMax.
  const t = Math.abs(theta) / cfg.thetaMax;

  // Cylinder position: centre card at z=0, others recede.
  const x = cfg.radius * Math.sin(theta);
  const z = cfg.radius * (Math.cos(theta) - 1);

  // Scale: interpolate edge->centre, then apply extra boost at centre.
  const baseScale = cfg.scaleEdge + (cfg.scaleCenter - cfg.scaleEdge) * (1 - t);
  const scaleBoost = 1 + (cfg.boost - 1) * (1 - t);
  const scale = baseScale * scaleBoost;

  // Opacity: interpolate edge->centre. Floor at 0.45 within the arc.
  const opacity = Math.max(
    0.45,
    cfg.opacityEdge + (cfg.opacityCenter - cfg.opacityEdge) * (1 - t),
  );

  // rotateY: 0 (cards face the viewer, logos stay readable).
  const rotateY = 0;

  return {
    index,
    theta,
    x,
    z,
    scale,
    opacity,
    rotateY,
    visible: true,
    isCenter,
  };
}

// -------------------------------------------------------------------
// Config factory.
// N = multiple of partnerCount that is at least ceil(2PI / initialStep).
// Then step = 2PI / N so the seam closes exactly.
// -------------------------------------------------------------------
interface ConfigOpts {
  cardWidth: number;
  gap: number;
  radiusFactor: number;
  radiusCap: number | null;
  thetaMaxDeg: number;
  arcSpeedPxS: number;
}

export function makeConfig(
  viewportW: number,
  partnerCount: number,
  opts: ConfigOpts,
): CylConfig {
  const { cardWidth, gap, radiusFactor, radiusCap, thetaMaxDeg, arcSpeedPxS } =
    opts;

  const R = radiusCap
    ? Math.min(radiusFactor * viewportW, radiusCap)
    : radiusFactor * viewportW;

  const initialStep = (cardWidth + gap) / R;
  const minN = Math.ceil((2 * Math.PI) / initialStep);
  // N must be a multiple of partnerCount so repeating the list never
  // creates adjacent duplicates.
  const N = Math.ceil(minN / partnerCount) * partnerCount;
  const step = (2 * Math.PI) / N;

  return {
    radius: R,
    thetaMax: (thetaMaxDeg * Math.PI) / 180,
    deltaTheta: step,
    nCards: N,
    cardWidth,
    gap,
    scaleCenter: 1.0,
    scaleEdge: 0.7,
    opacityCenter: 1.0,
    opacityEdge: 0.55,
    boost: 1.25,
    perspective: 1.5 * R,
    arcSpeedPxS,
  };
}

export function xlConfig(viewportW: number, partnerCount: number): CylConfig {
  return makeConfig(viewportW, partnerCount, {
    cardWidth: 260,
    gap: 16,
    radiusFactor: 0.46,
    radiusCap: 800,
    thetaMaxDeg: 75,
    arcSpeedPxS: 70,
  });
}

export function lConfig(viewportW: number, partnerCount: number): CylConfig {
  return makeConfig(viewportW, partnerCount, {
    cardWidth: 240,
    gap: 16,
    radiusFactor: 0.46,
    radiusCap: null,
    thetaMaxDeg: 75,
    arcSpeedPxS: 60,
  });
}

export function mConfig(viewportW: number, partnerCount: number): CylConfig {
  return makeConfig(viewportW, partnerCount, {
    cardWidth: 220,
    gap: 16,
    radiusFactor: 0.46,
    radiusCap: null,
    thetaMaxDeg: 75,
    arcSpeedPxS: 55,
  });
}

export function tConfig(viewportW: number, partnerCount: number): CylConfig {
  return makeConfig(viewportW, partnerCount, {
    cardWidth: 180,
    gap: 16,
    radiusFactor: 0.6,
    radiusCap: null,
    thetaMaxDeg: 60,
    arcSpeedPxS: 45,
  });
}

export function configFor(viewportW: number, partnerCount: number): CylConfig {
  if (viewportW >= 1536) return xlConfig(viewportW, partnerCount);
  if (viewportW >= 1280) return lConfig(viewportW, partnerCount);
  if (viewportW >= 1024) return mConfig(viewportW, partnerCount);
  return tConfig(viewportW, partnerCount); // 768 - 1023
}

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
  readonly partnerCount: number;
}

export function initCarousel(
  _track: HTMLElement,
  cards: HTMLElement[],
  partnerCount: number,
  getConfig: () => CylConfig,
  onUpdate?: (states: CardState[], centerName: string | null) => void,
): CarouselAPI {
  let phi = 0;
  let rafId = 0;
  let last = performance.now();
  let paused = false;
  let animating = true;

  // Smooth pause/resume: ease speed to 0 and back over ~0.3 s.
  let targetSpeed = 0; // px/s, set by pause/resume
  let currentSpeed = 0;
  let speedTransitionStart = 0; // ms, 0 when not transitioning
  const SPEED_EASE_MS = 300;

  const setTargetSpeed = (speed: number) => {
    targetSpeed = speed;
    speedTransitionStart = performance.now();
  };

  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    // Ease currentSpeed toward targetSpeed.
    if (speedTransitionStart > 0) {
      const elapsed = now - speedTransitionStart;
      const t = Math.min(1, elapsed / SPEED_EASE_MS);
      // ease-out-in cubic for smooth start and stop
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      currentSpeed = ease * targetSpeed;
      if (t >= 1) speedTransitionStart = 0;
    }

    if (!paused && animating && document.visibilityState !== "hidden") {
      const cfg = getConfig();
      const omega = currentSpeed / cfg.radius;
      phi -= omega * dt;
      // Keep phi bounded to prevent drift (wrap is idempotent in cardState).
      phi = wrapPI(phi);
      apply();
    }
    rafId = requestAnimationFrame(tick);
  };

  const apply = () => {
    const cfg = getConfig();
    const nCards = Math.min(cards.length, cfg.nCards);
    const states: CardState[] = [];
    let centerName: string | null = null;
    for (let i = 0; i < nCards; i++) {
      const s = cardState(i, phi, cfg);
      states.push(s);
      if (s.isCenter) {
        centerName =
          cards[i]?.querySelector<HTMLElement>(".partner-card__name")
            ?.textContent ?? null;
        if (!centerName) {
          const img = cards[i]?.querySelector<HTMLImageElement>("img");
          centerName = img?.alt ?? null;
        }
      }
    }
    // Hide any extra rendered cards beyond nCards.
    for (let i = nCards; i < cards.length; i++) {
      cards[i].style.visibility = "hidden";
    }
    if (onUpdate) onUpdate(states, centerName);
  };

  // Start.
  last = performance.now();
  const startCfg = getConfig();
  currentSpeed = startCfg.arcSpeedPxS;
  targetSpeed = startCfg.arcSpeedPxS;
  apply();
  rafId = requestAnimationFrame(tick);

  return {
    pause: () => {
      paused = true;
      setTargetSpeed(0);
    },
    resume: () => {
      paused = false;
      const cfg = getConfig();
      setTargetSpeed(cfg.arcSpeedPxS);
    },
    toggle: () => {
      paused = !paused;
      if (paused) {
        setTargetSpeed(0);
      } else {
        const cfg = getConfig();
        setTargetSpeed(cfg.arcSpeedPxS);
      }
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
    get partnerCount() {
      return partnerCount;
    },
  };
}
