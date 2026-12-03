/**
 * Animated map story.
 * Adapted from family-migration-story assets/template/src/MapStory.tsx (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * Labels stay in an HTML layer and move with translate3d, so the text does not
 * jitter when the map eases. Routes are drawn with packages/film/src/map-geometry.ts.
 * A photograph fades in and holds still: it does not zoom or breathe.
 * The chapter card sits on night. Reduced motion jumps to the finished frame.
 */
import { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import {
  createProjector,
  partialPath,
  pointAt,
  routePoly,
  type BBox,
  type LonLat,
} from "./map-geometry.ts";
import {
  GOLD,
  INK,
  NIGHT,
  ON_INK,
  PAPER,
  PARCHMENT,
  SEA,
  SEPIA,
  WINE,
  routeDrawFrames,
} from "./motion.ts";
import type {
  MetaJson,
  PlaceJson,
  RouteJson,
  StoryJsonScene,
  TimelineJson,
} from "./story-files.ts";

export type MapStoryProps = {
  story: StoryJsonScene[];
  routes: RouteJson[];
  places: Record<string, PlaceJson>;
  meta: MetaJson;
  timeline: TimelineJson;
  reducedMotion?: boolean;
};

const FRAME: BBox = { w: -15, s: 26, e: 58, n: 60 };
const FONT = '"Frank Ruhl Libre", "Times New Roman", serif';
const BODY = 'Assistant, "Arial Hebrew", "Helvetica Neue", sans-serif';

const emptyTimeline: TimelineJson = { fps: 30, total: 1, voice: "", scenes: [] };

export const sampleMapStoryProps: MapStoryProps = {
  story: [],
  routes: [],
  places: {},
  meta: {
    lang: "he",
    title: "משם לכאן",
    ui: {
      route: "מסלול מייצג",
      sources: "מקורות",
      publicDomain: "נחלת הכלל",
      noRestrictions: "בלי הגבלות",
      commons: "ויקישיתוף",
    },
    sourcesText: "",
  },
  timeline: emptyTimeline,
};

export function MapStory(props: MapStoryProps) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const reduced = useReducedMotion(props.reducedMotion);
  const project = useMemo(() => createProjector(FRAME, 18), []);
  const polys = useMemo(
    () =>
      Object.fromEntries(
        props.routes.map((route) => [route.id, routePoly(route.pts, project, route.bend)]),
      ),
    [project, props.routes],
  );
  const story = props.story;
  const timeline = props.timeline.scenes.length ? props.timeline : emptyTimeline;
  if (!story.length || !timeline.scenes.length) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: NIGHT,
          color: ON_INK,
          fontFamily: FONT,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div style={{ fontSize: 92 }}>{props.meta.title}</div>
      </AbsoluteFill>
    );
  }

  let index = 0;
  while (index < timeline.scenes.length - 1 && frame >= timeline.scenes[index + 1]!.from) index++;
  const timing = timeline.scenes[index]!;
  const scene = story[index] ?? story[story.length - 1]!;
  const local = frame - timing.from;
  const drawFrames = routeDrawFrames(fps);

  const camera = cameraFor(story, index, project, width / height, reduced ? 1 : ease(local / 24));
  const [vx, vy, vw] = camera;
  const vh = vw / (width / height);
  const viewBox = `${vx - vw / 2} ${vy - vh / 2} ${vw} ${vh}`;
  const unit = vw / width;

  const labels: { key: string; text: string; x: number; y: number }[] = [];
  const seenPlaces = new Set<string>();
  for (let cursor = 0; cursor <= index; cursor++) {
    for (const id of story[cursor]?.places ?? []) seenPlaces.add(id);
  }

  const routeNodes = props.routes.map((route) => {
    const owner = story.findIndex((item) => item.routes?.some(([id]) => id === route.id));
    if (owner < 0 || index < owner) return null;
    const start = timeline.scenes[owner]?.from ?? 0;
    const progress = reduced ? 1 : clamp((frame - start) / drawFrames);
    if (progress <= 0) return null;
    const poly = polys[route.id];
    if (!poly) return null;
    const end = pointAt(poly, poly.len * progress);
    return (
      <g key={route.id}>
        <path
          d={partialPath(poly, progress)}
          fill="none"
          stroke={WINE}
          strokeWidth={4.5 * unit}
          strokeLinecap="round"
          strokeDasharray={`${1.2 * unit} ${11 * unit}`}
        />
        <circle cx={end.x} cy={end.y} r={5 * unit} fill={WINE} />
      </g>
    );
  });

  const placeNodes = Object.entries(props.places).map(([id, place]) => {
    if (!seenPlaces.has(id)) return null;
    const [x, y] = project(place.c);
    labels.push({ key: id, text: place.n, x, y });
    const here = scene.focus?.includes(id);
    return (
      <circle
        key={id}
        cx={x}
        cy={y}
        r={(here ? 8 : 5) * unit}
        fill={here ? WINE : INK}
        stroke={PAPER}
        strokeWidth={1.5 * unit}
      />
    );
  });

  const line = timing.lines.find((item, lineIndex) => {
    const next = timing.lines[lineIndex + 1];
    const end = next ? next.from : item.from + item.frames;
    return local >= item.from && local < end;
  });
  const lineIndex = line ? timing.lines.indexOf(line) : 0;
  const photos = (scene.imgs ?? []).filter((item) => item.line <= lineIndex);
  const photoOpacity = photos.length ? (reduced ? 1 : clamp(local / 12)) : 0;
  const cardOpacity = scene.card ? (reduced ? 1 : cardFade(local, fps)) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: SEA, color: INK, fontFamily: BODY }}>
      <svg
        width={width}
        height={height}
        viewBox={viewBox}
        style={{ position: "absolute", inset: 0 }}
      >
        <rect x={-4000} y={-4000} width={12000} height={12000} fill={SEA} />
        <rect x={0} y={0} width={2000} height={2000} fill={PARCHMENT} opacity={0.35} />
        {routeNodes}
        {placeNodes}
      </svg>
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        {labels.map((label) => {
          const sx = ((label.x - (vx - vw / 2)) / vw) * width;
          const sy = ((label.y - (vy - vh / 2)) / vh) * height;
          if (sx < -80 || sy < -40 || sx > width + 80 || sy > height + 40) return null;
          return (
            <div
              key={label.key}
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                whiteSpace: "nowrap",
                transform: `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0)`,
                fontFamily: '"Amatic SC", cursive',
                fontSize: 36,
                color: INK,
              }}
            >
              {label.text}
            </div>
          );
        })}
      </AbsoluteFill>
      {photoOpacity > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 220,
            display: "flex",
            gap: 16,
            opacity: photoOpacity,
          }}
        >
          {photos.map((photo) => (
            <div
              key={photo.key}
              style={{
                width: 360,
                background: PAPER,
                border: `1px solid ${INK}`,
                boxShadow: `inset 0 0 0 1px ${GOLD}`,
              }}
            >
              {photo.src && photo.src.endsWith(".mp4") ? (
                <video
                  src={photo.src}
                  muted
                  playsInline
                  autoPlay={!reduced}
                  style={{ width: "100%", height: 220, objectFit: "cover" }}
                />
              ) : photo.src ? (
                <Img src={photo.src} style={{ width: "100%", height: 220, objectFit: "cover" }} />
              ) : (
                <div style={{ height: 220, background: PARCHMENT }} />
              )}
              <div style={{ padding: 12, color: SEPIA, fontSize: 16 }}>
                <div>{photo.caption}</div>
                <div>
                  {photo.author} · {photo.license}
                  {photo.page ? ` · ${photo.page}` : ""}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {!scene.credits ? (
        <div style={{ position: "absolute", left: 72, top: 48, fontFamily: FONT }}>
          <div style={{ fontFamily: '"Amatic SC", cursive', fontSize: 84, lineHeight: 1 }}>
            {scene.years}
          </div>
          <div style={{ fontSize: 42 }}>{scene.title}</div>
          {scene.routes?.length ? (
            <div style={{ marginTop: 8, color: SEPIA, letterSpacing: 2 }}>
              • • • {props.meta.ui.route}
            </div>
          ) : null}
        </div>
      ) : null}
      {!scene.credits ? (
        <div
          style={{
            position: "absolute",
            right: 64,
            top: 56,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            alignItems: "flex-end",
          }}
        >
          <div style={{ border: `1px solid ${WINE}`, borderRadius: 999, padding: "6px 14px" }}>
            {scene.part}
          </div>
          {(scene.facts ?? []).map((fact) => (
            <div
              key={fact}
              style={{
                background: fact.startsWith("W|") ? PAPER : "transparent",
                padding: "4px 10px",
              }}
            >
              {fact.replace(/^W\|/, "")}
            </div>
          ))}
        </div>
      ) : null}
      {line ? (
        <div
          style={{
            position: "absolute",
            left: 80,
            right: 80,
            bottom: 48,
            textAlign: "center",
            fontSize: 32,
          }}
        >
          {line.text}
        </div>
      ) : null}
      {cardOpacity > 0 ? (
        <AbsoluteFill
          style={{
            backgroundColor: NIGHT,
            color: ON_INK,
            opacity: cardOpacity,
            justifyContent: "center",
            alignItems: "center",
            fontFamily: FONT,
          }}
        >
          <div style={{ letterSpacing: 6, color: GOLD }}>{scene.cardKick}</div>
          <div style={{ fontSize: 96, marginTop: 12 }}>{scene.card}</div>
          <div style={{ marginTop: 16, color: GOLD }}>{scene.cardSub}</div>
        </AbsoluteFill>
      ) : null}
      {scene.credits ? (
        <AbsoluteFill
          style={{ backgroundColor: NIGHT, color: ON_INK, padding: 80, fontFamily: BODY }}
        >
          <div style={{ fontFamily: FONT, fontSize: 64 }}>{props.meta.ui.sources}</div>
          <div style={{ whiteSpace: "pre-line", color: GOLD, marginTop: 16 }}>
            {props.meta.sourcesText}
          </div>
          {(scene.imgs ?? []).map((item) => (
            <div key={item.key}>
              {item.author} · {item.license} · {item.page}
            </div>
          ))}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
}

function useReducedMotion(forced?: boolean): boolean {
  const [system, setSystem] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setSystem(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return forced === true || system;
}

function cameraFor(
  story: StoryJsonScene[],
  index: number,
  project: (point: LonLat) => [number, number],
  aspect: number,
  blend: number,
): [number, number, number] {
  const current = viewOf(story[index], project, aspect);
  if (index === 0 || blend >= 1) return current;
  const previous = viewOf(story[index - 1], project, aspect);
  const t = ease(blend);
  return [
    previous[0] + (current[0] - previous[0]) * t,
    previous[1] + (current[1] - previous[1]) * t,
    previous[2] + (current[2] - previous[2]) * t,
  ];
}

function viewOf(
  scene: StoryJsonScene | undefined,
  project: (point: LonLat) => [number, number],
  aspect: number,
): [number, number, number] {
  const cam = scene?.cam ?? [FRAME.w, FRAME.s, FRAME.e, FRAME.n];
  const a = project([cam[0], cam[3]]);
  const b = project([cam[2], cam[1]]);
  const cx = (a[0] + b[0]) / 2;
  const cy = (a[1] + b[1]) / 2;
  const width = Math.max(80, Math.abs(b[0] - a[0]) * 1.3);
  const height = width / aspect;
  return [cx, cy, Math.max(width, height * aspect)];
}

function cardFade(local: number, fps: number): number {
  const span = Math.round(2.1 * fps);
  return interpolate(local, [0, 8, span - 10, span], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function ease(value: number): number {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}
