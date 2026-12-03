"use client";

import { useEffect, useId, useState } from "react";
import { duration, ease, route as routeToken } from "../../tokens";
import { useReducedMotion } from "../../motion";

export interface RouteProps {
  /** SVG path data, origin → destination. */
  d: string;
  /**
   * main: the family route (one per product map).
   * secondOrigin (locked): same wine and dash, ~75% width, drawn AFTER the main route, ending at the same arrival ring.
   * pale: the waiting/empty route, sepia, not drawn.
   */
  variant?: "main" | "secondOrigin" | "pale";
  /** Main-route stroke width in map units. The second origin is 0.75× this. Default 4.5 (1600px artboard). */
  width?: number;
  /** "once" draws with stroke-dashoffset through a solid mask (1800ms, ease-paper). "static" is already drawn. */
  draw?: "once" | "static";
  /** Start drawing. Default true. Flip to true once; flipping back does not erase (no loops). */
  play?: boolean;
  /** Extra delay. secondOrigin defaults to the route duration so it follows the main line. */
  delayMs?: number;
  durationMs?: number;
  onDrawn?: () => void;
}

/**
 * The dotted wine route. The dots themselves are never dash-animated: a solid mask path with pathLength=100
 * is drawn, and the dotted stroke shows through it. Reduced motion: the full line, no transition.
 */
export function Route({
  d,
  variant = "main",
  width = routeToken.strokeWidthAt1600,
  draw = "once",
  play = true,
  delayMs,
  durationMs = duration.route,
  onDrawn,
}: RouteProps) {
  const reduce = useReducedMotion();
  const id = `mkr${useId().replace(/:/g, "")}`;
  const w = variant === "secondOrigin" ? width * routeToken.secondWidthScale : width;
  const k = width / routeToken.strokeWidthAt1600;
  const [dash, gap] = routeToken.dasharray.split(" ").map(Number);
  const dasharray = `${dash * k} ${gap * k}`;
  const delay = delayMs ?? (variant === "secondOrigin" ? duration.route : 0);
  const animate = draw === "once" && variant !== "pale" && !reduce;
  const [drawn, setDrawn] = useState(!animate);
  useEffect(() => {
    if (!animate) {
      setDrawn(true);
      return;
    }
    if (!play) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => setDrawn(true))));
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [animate, play]);
  useEffect(() => {
    if (!drawn || !onDrawn) return;
    const t = window.setTimeout(onDrawn, animate ? delay + durationMs : 0);
    return () => clearTimeout(t);
  }, [drawn, animate, delay, durationMs, onDrawn]);
  const color = variant === "pale" ? "var(--mk-sepia)" : "var(--mk-route-color, var(--mk-wine))";
  return (
    <g className={`mkds-route mkds-route--${variant}`} data-route={variant}>
      {animate ? (
        <defs>
          <mask id={id} maskUnits="userSpaceOnUse">
            <path
              d={d}
              pathLength={100}
              fill="none"
              stroke="#fff"
              strokeWidth={w * 4}
              strokeLinecap="round"
              style={{
                strokeDasharray: 100,
                strokeDashoffset: drawn ? 0 : 100,
                transition: drawn
                  ? `stroke-dashoffset ${durationMs}ms ${ease.paper} ${delay}ms`
                  : "none",
              }}
            />
          </mask>
        </defs>
      ) : null}
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeOpacity={variant === "pale" ? 0.45 : 1}
        strokeWidth={w}
        strokeLinecap="round"
        strokeDasharray={dasharray}
        mask={animate ? `url(#${id})` : undefined}
      />
    </g>
  );
}
