"use client";

import type { CSSProperties } from "react";

import { labelOffset, type Pt } from "./project";
import { routeDraw, routeDrawVars } from "./route-draw";
import type { DrawSnap } from "./use-route-draw";

type DraftPin = { id: string; name: string; year: string; at: Pt; ring?: boolean };

export function RouteStage({
  title,
  badge,
  example,
  theirs,
  exampleOpacity,
  draftPins,
  camera,
}: {
  title: string;
  badge: string;
  example: DrawSnap;
  theirs: DrawSnap | null;
  exampleOpacity: number;
  draftPins: DraftPin[];
  camera: { head: Pt; scale: number };
}) {
  const { w, h } = routeDraw.poster;
  const style = {
    ...routeDrawVars(),
    "--rd-scale": String(camera.scale),
    "--rd-ox": `${(camera.head.x / w) * 100}%`,
    "--rd-oy": `${(camera.head.y / h) * 100}%`,
  } as CSSProperties;
  return (
    <div className="rd-stage" style={style}>
      <div className="rd-frame">
        {/* Engraved base is the first paint. The route is drawn on top of it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="rd-base" src="/landing/hero-map-base.png" alt="" width={w} height={h} />
        <svg className="rd-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <RouteLines snap={example} opacity={exampleOpacity} />
          {theirs ? <RouteLines snap={theirs} opacity={1} /> : null}
        </svg>
        <div className="rd-labels">
          <StopLabels snap={example} ghost={exampleOpacity < 1} />
          {theirs ? <StopLabels snap={theirs} ghost={false} /> : null}
          {draftPins.map((pin) => (
            <StopMark
              key={pin.id}
              at={pin.at}
              name={pin.name}
              year={pin.year}
              ring={pin.ring}
              shown
            />
          ))}
        </div>
        <div className="rd-title" style={{ opacity: example.title }}>
          <span className="rd-badge">{badge}</span>
          <h1 id="route-title">{title}</h1>
        </div>
      </div>
    </div>
  );
}

function RouteLines({ snap, opacity }: { snap: DrawSnap; opacity: number }) {
  return (
    <g style={{ opacity, transition: "opacity 400ms linear" }}>
      {snap.legs.map((leg, index) => (
        <path
          key={index}
          d={leg.d}
          fill="none"
          stroke="var(--mk-wine)"
          strokeWidth={routeDraw.strokeWidth}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={leg.offset}
        />
      ))}
    </g>
  );
}

function StopLabels({ snap, ghost }: { snap: DrawSnap; ghost: boolean }) {
  const centroid = centroidOf(snap.stops.map((stop) => stop.at));
  return (
    <>
      {snap.stops.map((stop, index) => {
        const prev = snap.stops[index - 1]?.at ?? null;
        const next = snap.stops[index + 1]?.at ?? null;
        const offset = labelOffset(stop.at, prev, next, centroid);
        return (
          <StopMark
            key={stop.place.id}
            at={{ x: stop.at.x + offset.x, y: stop.at.y + offset.y }}
            dotAt={stop.at}
            name={stop.place.name}
            year={stop.place.year}
            ring={stop.place.ring}
            shown={stop.shown}
            ghost={ghost}
          />
        );
      })}
    </>
  );
}

function StopMark({
  at,
  dotAt,
  name,
  year,
  ring,
  shown,
  ghost,
}: {
  at: Pt;
  dotAt?: Pt;
  name: string;
  year: string;
  ring?: boolean;
  shown: boolean;
  ghost?: boolean;
}) {
  const { w, h } = routeDraw.poster;
  const dot = dotAt ?? at;
  return (
    <>
      <span
        className={ring ? "rd-arrival" : "rd-dot"}
        data-on={shown ? "true" : "false"}
        style={{
          left: `${(dot.x / w) * 100}%`,
          top: `${(dot.y / h) * 100}%`,
          opacity: ghost && shown ? 0.4 : undefined,
        }}
      >
        {shown && !ring ? <span className="rd-pulse" /> : null}
      </span>
      <span
        className="rd-label"
        data-on={shown ? "true" : "false"}
        style={{
          left: `${(at.x / w) * 100}%`,
          top: `${(at.y / h) * 100}%`,
          opacity: ghost && shown ? 0.35 : undefined,
        }}
      >
        <span className="rd-name">{name}</span>
        {year ? <span className="rd-year">{year}</span> : null}
      </span>
    </>
  );
}

function centroidOf(points: Pt[]): Pt {
  if (!points.length) return { x: 0, y: 0 };
  const sum = points.reduce((acc, point) => ({ x: acc.x + point.x, y: acc.y + point.y }), {
    x: 0,
    y: 0,
  });
  return { x: sum.x / points.length, y: sum.y / points.length };
}
