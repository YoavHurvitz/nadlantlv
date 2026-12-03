"use client";

import { useEffect, useState } from "react";

import { readRoute, type SavedRoute } from "./route-session";
import { projectLeg, toPath } from "./project";
import { routeDraw } from "./route-draw";

import "@/styles/route-draw.css";

/** Static miniature of the route already drawn. No second animation. */
export function RouteThumb() {
  const [route, setRoute] = useState<SavedRoute | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setRoute(readRoute()));
    return () => cancelAnimationFrame(frame);
  }, []);
  const stops = (route?.stops ?? []).filter((stop) => stop.place);
  if (stops.length < 2) return null;
  const { w, h } = routeDraw.poster;
  return (
    <div className="rd-thumb" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/landing/hero-map-base.png" alt="" />
      <svg viewBox={`0 0 ${w} ${h}`}>
        {stops.slice(0, -1).map((stop, index) => {
          const next = stops[index + 1]!;
          if (!stop.place || !next.place) return null;
          return (
            <path
              key={stop.name}
              d={toPath(projectLeg(stop.place, next.place))}
              fill="none"
              stroke="var(--mk-wine)"
              strokeWidth={routeDraw.strokeWidth}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    </div>
  );
}
