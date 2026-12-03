/**
 * Route-draw timings and label styling.
 * Maya can replace these numbers without touching the draw sequence.
 * The hero, the live pins, and the family's own route all read this module.
 */
export const routeDraw = {
  /** Title and the example tag. */
  titleFadeMs: 400,
  /** One wine stroke. */
  strokeWidth: 2.5,
  /** First stop lands this long after the map is already visible. */
  startDelayMs: 300,
  /** One leg, origin → next stop. */
  legMs: 900,
  /** cubic-bezier(.65, 0, .35, 1) */
  ease: [0.65, 0, 0.35, 1] as const,
  /** Hold at a stop before the next leg. */
  pauseMs: 250,
  /** Ink dot, 0.6 → 1. */
  dotFrom: 0.6,
  dotMs: 220,
  /** One soft ring. It does not repeat. */
  ringMs: 600,
  /** Place name: Amatic, ink, rise + fade. */
  labelMs: 260,
  labelLagMs: 120,
  labelRisePx: 6,
  /** Offset so the label sits on the outer side of the curve. */
  labelGap: 28,
  /** Year under the name, Assistant, 70% ink. */
  yearInk: 0.7,
  /** CTA fades in this long after the last stop has landed. */
  ctaLagMs: 40,
  /** Whole stage, transform only, following the line's head. */
  camera: { from: 1, to: 1.08 },
  /** Share of the way the camera centre moves toward the line's head. */
  follow: 0.22,
  followMobile: 0.12,
  /** After submit, the example route stays as a ghost. */
  exampleFade: 0.15,
  /** While the form is open, the example is dimmer and its labels are gone. */
  exampleFormFade: 0.38,
  /** Hold on the arrival ring before the next example family. */
  holdMs: 2500,
  /** Fade between example families. */
  fadeMs: 400,
  /** Their leg starts this long after the click. */
  submitLegDelayMs: 350,
  /** Engraved sheet the hero projects onto. */
  board: { w: 1900, h: 1735 },
  /** Older poster artboard, still used by the checkout thumbnail. */
  poster: { w: 838, h: 908 },
} as const;

export const routeDrawEase = `cubic-bezier(${routeDraw.ease.join(", ")})`;

/**
 * Clock time when the CTA may appear: last stop has landed, plus the short lag.
 * Three stops finish at 3.3s. A shorter route finishes sooner, with the same leg timing.
 */
export function routeDrawDuration(stopCount: number): number {
  if (stopCount < 1) return 0;
  let t = routeDraw.startDelayMs + routeDraw.dotMs + routeDraw.pauseMs;
  for (let leg = 0; leg < stopCount - 1; leg += 1) {
    t += routeDraw.legMs + routeDraw.dotMs;
    if (leg + 1 < stopCount - 1) t += routeDraw.pauseMs;
  }
  if (stopCount === 1) return routeDraw.startDelayMs + routeDraw.dotMs + routeDraw.ctaLagMs;
  return t + routeDraw.ctaLagMs;
}

export function routeDrawVars(): Record<string, string> {
  return {
    "--rd-title": `${routeDraw.titleFadeMs}ms`,
    "--rd-leg": `${routeDraw.legMs}ms`,
    "--rd-ease": routeDrawEase,
    "--rd-dot": `${routeDraw.dotMs}ms`,
    "--rd-dot-from": String(routeDraw.dotFrom),
    "--rd-ring": `${routeDraw.ringMs}ms`,
    "--rd-label": `${routeDraw.labelMs}ms`,
    "--rd-rise": `${routeDraw.labelRisePx}px`,
    "--rd-year": String(routeDraw.yearInk),
    "--rd-stroke": `${routeDraw.strokeWidth}`,
    "--rd-ghost": String(routeDraw.exampleFade),
  };
}

/** Solve y at x for the configured cubic bezier. */
export function routeEase(amount: number): number {
  const [x1, y1, x2, y2] = routeDraw.ease;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  let t = amount;
  for (let i = 0; i < 6; i++) {
    const dx = sampleX(t) - amount;
    if (Math.abs(dx) < 1e-4) break;
    const slope = sampleDX(t);
    if (Math.abs(slope) < 1e-6) break;
    t -= dx / slope;
  }
  return sampleY(Math.min(1, Math.max(0, t)));
}
