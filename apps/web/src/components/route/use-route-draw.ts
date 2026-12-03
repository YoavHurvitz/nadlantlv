"use client";

import { useLayoutEffect, useState } from "react";

import type { RoutePlace } from "./example-family";
import { pointAlong, projectLeg, projectPoster, type Pt } from "./project";
import { routeDraw, routeDrawDuration, routeEase } from "./route-draw";

export type LegSnap = { d: string; points: Pt[]; offset: number };
export type StopSnap = { place: RoutePlace; at: Pt; shown: boolean };

export type DrawSnap = {
  title: number;
  legs: LegSnap[];
  stops: StopSnap[];
  head: Pt;
  scale: number;
  done: boolean;
};

type Placed = RoutePlace & { place: [number, number] };

function reducedNow(): boolean {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    /[?&]still\b/.test(window.location.search) ||
    document.documentElement.classList.contains("reduce-motion")
  );
}

function geometry(stops: RoutePlace[]) {
  const placed = stops.filter((stop): stop is Placed => stop.place != null);
  const legs = [];
  for (let index = 0; index < placed.length - 1; index++) {
    const points = projectLeg(placed[index]!.place, placed[index + 1]!.place);
    const d = points
      .map(
        (point, pointIndex) =>
          `${pointIndex === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
      )
      .join(" ");
    legs.push({ points, d });
  }
  const ats = placed.map((stop) => projectPoster(stop.place[0], stop.place[1]));
  return { placed, legs, ats };
}

function cameraScale(progress: number): number {
  if (typeof window !== "undefined" && window.innerWidth < 800) return routeDraw.camera.from;
  return routeDraw.camera.from + (routeDraw.camera.to - routeDraw.camera.from) * progress;
}

function finalSnap(stops: RoutePlace[]): DrawSnap {
  const { legs, ats, placed } = geometry(stops);
  const head = ats[ats.length - 1] ?? { x: routeDraw.poster.w / 2, y: routeDraw.poster.h / 2 };
  return {
    title: 1,
    legs: legs.map((leg) => ({ ...leg, offset: 0 })),
    stops: placed.map((place, index) => ({ place, at: ats[index]!, shown: true })),
    head,
    scale: cameraScale(1),
    done: true,
  };
}

function hiddenSnap(stops: RoutePlace[]): DrawSnap {
  const { legs, ats, placed } = geometry(stops);
  return {
    title: 0,
    legs: legs.map((leg) => ({ ...leg, offset: 100 })),
    stops: placed.map((place, index) => ({ place, at: ats[index]!, shown: false })),
    head: ats[0] ?? { x: routeDraw.poster.w / 2, y: routeDraw.poster.h / 2 },
    scale: routeDraw.camera.from,
    done: false,
  };
}

export function useRouteDraw(stops: RoutePlace[], play: boolean): DrawSnap {
  const key = stops.map((stop) => `${stop.id}:${stop.place?.join(",") ?? ""}`).join("|");
  const [snap, setSnap] = useState<DrawSnap>(() => hiddenSnap(stops));

  useLayoutEffect(() => {
    if (!play || stops.filter((stop) => stop.place).length < 2 || reducedNow()) {
      const frame = requestAnimationFrame(() =>
        setSnap(stops.some((stop) => stop.place) ? finalSnap(stops) : hiddenSnap(stops)),
      );
      return () => cancelAnimationFrame(frame);
    }
    const { legs, ats, placed } = geometry(stops);
    const total = routeDrawDuration(placed.length);
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const elapsed = now - started;
      let cursor = 0;
      const shown = placed.map(() => false);
      const offsets = legs.map(() => 100);
      let head = ats[0] ?? { x: 0, y: 0 };
      for (let index = 0; index < placed.length; index++) {
        const stopEnd = cursor + routeDraw.pauseMs;
        if (elapsed >= cursor) shown[index] = true;
        if (index === placed.length - 1) {
          head = ats[index]!;
          break;
        }
        const legStart = stopEnd;
        const legEnd = legStart + routeDraw.legMs;
        if (elapsed >= legEnd) {
          offsets[index] = 0;
          head = ats[index + 1]!;
        } else if (elapsed >= legStart) {
          const amount = routeEase((elapsed - legStart) / routeDraw.legMs);
          offsets[index] = (1 - amount) * 100;
          head = pointAlong(legs[index]!.points, amount);
        } else {
          head = ats[index]!;
        }
        cursor = legEnd;
      }
      const progress = Math.min(1, elapsed / total);
      setSnap({
        title: Math.min(1, elapsed / routeDraw.titleFadeMs),
        legs: legs.map((leg, index) => ({ ...leg, offset: offsets[index]! })),
        stops: placed.map((place, index) => ({ place, at: ats[index]!, shown: shown[index]! })),
        head,
        scale: cameraScale(progress),
        done: elapsed >= total,
      });
      if (elapsed < total) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // `key` is the stop identity. The array itself is rebuilt by the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, key]);

  return snap;
}
