"use client";

import { useEffect, useState } from "react";
import { duration, ease, route as routeToken } from "../../tokens";
import { useReducedMotion } from "../../motion";

export interface PinProps {
  x: number;
  y: number;
  /** origin = filled wine (משם). waypoint = open stop. destination = ring (לכאן). Never swap them. */
  kind: "origin" | "waypoint" | "destination";
  /** Scale against the 1600px artboard sizes (origin r 9, ring r 13). */
  scale?: number;
  /** Drop and settle: from 36px above, 700ms ease-ink, no bounce. "static" = already placed. */
  settle?: "drop" | "static";
  play?: boolean;
  delayMs?: number;
  label?: string;
}

export function Pin({
  x,
  y,
  kind,
  scale = 1,
  settle = "drop",
  play = true,
  delayMs = 0,
  label,
}: PinProps) {
  const reduce = useReducedMotion();
  const animate = settle === "drop" && !reduce;
  const [down, setDown] = useState(!animate);
  useEffect(() => {
    if (!animate) {
      setDown(true);
      return;
    }
    if (!play) return;
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setDown(true)));
    return () => cancelAnimationFrame(r);
  }, [animate, play]);
  const style = {
    transform: down ? "none" : "translateY(-36px)",
    opacity: down ? 1 : 0,
    transition:
      animate && down
        ? `transform ${duration.medium}ms ${ease.ink} ${delayMs}ms, opacity ${duration.short}ms ${ease.ink} ${delayMs}ms`
        : "none",
    transformBox: "fill-box" as const,
    transformOrigin: "center bottom",
  };
  const r = routeToken.originR * scale;
  return (
    <g
      className={`mkds-pin mkds-pin--${kind}`}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {kind === "origin" ? <circle cx={x} cy={y} r={r} fill="var(--mk-wine)" /> : null}
      {kind === "waypoint" ? (
        <circle
          cx={x}
          cy={y}
          r={r * 0.75}
          fill="var(--mk-paper)"
          stroke="var(--mk-wine)"
          strokeWidth={1.8 * scale}
        />
      ) : null}
      {kind === "destination" ? (
        <>
          <circle
            cx={x}
            cy={y}
            r={routeToken.destRingR * scale}
            fill="none"
            stroke="var(--mk-wine)"
            strokeWidth={2 * scale}
          />
          <circle cx={x} cy={y} r={routeToken.destInnerR * scale} fill="var(--mk-wine)" />
        </>
      ) : null}
    </g>
  );
}
