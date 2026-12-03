"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks, sized in CSS */

import { useEffect, useId, useRef, useState } from "react";
import type { Map as MlMap } from "maplibre-gl";

import { ATLAS_STYLE } from "@/lib/atlas-style";
import type { AtlasCoord, AtlasLang, AtlasStop } from "@/lib/atlas-types";

type Point = { x: number; y: number };
type DrawState = "hidden" | "draw" | "shown";

type Props = {
  /** Full route, or the already-drawn prefix when `tail` is set. */
  main: AtlasCoord[];
  second: AtlasCoord[] | null;
  tail: AtlasCoord[] | null;
  tailToken: number;
  stops: AtlasStop[];
  locale: AtlasLang;
  ink: boolean;
  mainState: DrawState;
  secondState: DrawState;
  showPins: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Dots crawl the representative route while research is still gathering. */
  crawling?: boolean;
};

type Lines = {
  main: AtlasCoord[];
  second: AtlasCoord[] | null;
  tail: AtlasCoord[] | null;
  stops: AtlasStop[];
};

function fitPadding(width: number, height: number) {
  const x = Math.max(16, Math.min(56, Math.floor(width * 0.08), Math.floor(width / 2) - 12));
  const y = Math.max(20, Math.min(96, Math.floor(height * 0.14), Math.floor(height / 2) - 12));
  return {
    top: y,
    bottom: Math.max(48, Math.min(y, Math.floor(height / 2) - 12)),
    left: x,
    right: x,
  };
}

function project(map: MlMap, line: AtlasCoord[]): string {
  let path = "";
  line.forEach((coord, index) => {
    const point = map.project(coord);
    path += `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`;
  });
  return path;
}

export function AtlasMap({
  main,
  second,
  tail,
  tailToken,
  stops,
  locale,
  ink,
  mainState,
  secondState,
  showPins,
  selectedId,
  onSelect,
  crawling = false,
}: Props) {
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const apiRef = useRef<typeof import("maplibre-gl") | null>(null);
  const linesRef = useRef<Lines>({ main, second, tail, stops });

  useEffect(() => {
    linesRef.current = { main, second, tail, stops };
  });
  const maskId = useId().replace(/:/g, "");
  const [paths, setPaths] = useState({ main: "", tail: "", second: "" });
  const [pins, setPins] = useState<Record<string, Point>>({});
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = mapNode.current;
    if (!node) return;
    let map: MlMap | null = null;
    let cancelled = false;

    const paint = () => {
      const created = mapRef.current;
      if (!created) return;
      const lines = linesRef.current;
      const width = created.getContainer().clientWidth;
      const height = created.getContainer().clientHeight;
      setSize({ w: width, h: height });
      setPaths({
        main: project(created, lines.main),
        tail: lines.tail ? project(created, lines.tail) : "",
        second: lines.second ? project(created, lines.second) : "",
      });
      const next: Record<string, Point> = {};
      for (const stop of lines.stops) next[stop.id] = created.project([stop.lng, stop.lat]);
      setPins(next);
    };

    const fit = () => {
      const created = mapRef.current;
      const api = apiRef.current;
      if (!created || !api) return;
      const width = created.getContainer().clientWidth;
      const height = created.getContainer().clientHeight;
      if (width < 32 || height < 32) return;
      const lines = linesRef.current;
      const bounds = new api.LngLatBounds();
      const extend = (coord: AtlasCoord) => bounds.extend(coord);
      lines.main.forEach(extend);
      lines.tail?.forEach(extend);
      lines.second?.forEach(extend);
      lines.stops.forEach((stop) => bounds.extend([stop.lng, stop.lat]));
      if (bounds.isEmpty()) return;
      created.fitBounds(bounds, {
        padding: fitPadding(width, height),
        maxZoom: 5,
        duration: 0,
      });
    };

    const revealTimers: number[] = [];

    void (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !mapNode.current) return;
      maplibre.setWorkerUrl("/maplibre-gl-worker.js");
      apiRef.current = maplibre;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const created = new maplibre.Map({
        container: mapNode.current,
        style: ATLAS_STYLE,
        center: linesRef.current.main[0] ?? [35, 40],
        zoom: 2,
        minZoom: 0,
        maxZoom: 8,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        fadeDuration: reduced ? 0 : 180,
      });
      map = created;
      mapRef.current = created;
      created.addControl(new maplibre.AttributionControl({ compact: true }), "bottom-left");
      created.touchZoomRotate.disableRotation();
      let revealed = false;
      const reveal = () => {
        if (cancelled || revealed) return;
        const width = created.getContainer().clientWidth;
        const height = created.getContainer().clientHeight;
        if (width < 32 || height < 32) return;
        revealed = true;
        created.resize();
        fit();
        paint();
        setReady(true);
      };
      created.on("load", reveal);
      for (const ms of [400, 1200, 2500]) revealTimers.push(window.setTimeout(reveal, ms));
      created.on("move", paint);
      created.on("resize", () => {
        fit();
        paint();
      });
      created.on("error", (event) => {
        const message = String(event.error?.message ?? "");
        if (/style|sprite|glyph/i.test(message)) setFailed(true);
      });
    })();

    return () => {
      cancelled = true;
      for (const id of revealTimers) window.clearTimeout(id);
      map?.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const api = apiRef.current;
    if (!map || !api || !ready) return;
    const width = map.getContainer().clientWidth;
    const height = map.getContainer().clientHeight;
    if (width < 32 || height < 32) return;
    const bounds = new api.LngLatBounds();
    const extend = (coord: AtlasCoord) => bounds.extend(coord);
    main.forEach(extend);
    tail?.forEach(extend);
    second?.forEach(extend);
    stops.forEach((stop) => bounds.extend([stop.lng, stop.lat]));
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: fitPadding(width, height), maxZoom: 5, duration: 0 });
    }
    setSize({ w: width, h: height });
    setPaths({
      main: project(map, main),
      tail: tail ? project(map, tail) : "",
      second: second ? project(map, second) : "",
    });
    const next: Record<string, Point> = {};
    for (const stop of stops) next[stop.id] = map.project([stop.lng, stop.lat]);
    setPins(next);
  }, [main, second, tail, stops, ready]);

  const drawingTail = Boolean(tail && paths.tail);

  return (
    <div
      className={crawling ? "atlas-map-frame is-crawling" : "atlas-map-frame"}
      data-testid="atlas-map"
    >
      <div className={ink && ready ? "atlas-map-canvas is-inking" : "atlas-map-canvas"}>
        <div ref={mapNode} className="atlas-maplibre" />
        {ready ? (
          <svg
            className="atlas-svg"
            width={size.w}
            height={size.h}
            aria-hidden="true"
            data-testid="atlas-route"
          >
            <defs>
              <mask id={`${maskId}-main`} className={maskClass(drawingTail ? "draw" : mainState)}>
                <path
                  key={drawingTail ? `tail-${tailToken}` : "main"}
                  d={drawingTail ? paths.tail : paths.main}
                  pathLength={100}
                  className="mk-draw"
                  stroke="white"
                  strokeWidth={18}
                  fill="none"
                />
              </mask>
              <mask id={`${maskId}-second`} className={maskClass(secondState)}>
                <path
                  d={paths.second}
                  pathLength={100}
                  className="mk-draw"
                  stroke="white"
                  strokeWidth={16}
                  fill="none"
                />
              </mask>
            </defs>
            {drawingTail ? (
              <path d={paths.main} className="atlas-stroke" strokeWidth={4.5} fill="none" />
            ) : null}
            <path
              d={drawingTail ? paths.tail : paths.main}
              className="atlas-stroke"
              strokeWidth={4.5}
              fill="none"
              mask={`url(#${maskId}-main)`}
            />
            {paths.second ? (
              <path
                d={paths.second}
                className="atlas-stroke"
                strokeWidth={3.375}
                fill="none"
                mask={`url(#${maskId}-second)`}
              />
            ) : null}
          </svg>
        ) : null}
        {ready
          ? stops.map((stop, index) => {
              const point = pins[stop.id];
              if (!point) return null;
              const dest = stop.kind === "destination";
              return (
                <button
                  key={stop.id}
                  type="button"
                  className={`atlas-pin${dest ? " atlas-pin-dest" : ""}${selectedId === stop.id ? " is-selected" : ""}${showPins ? "" : " is-held"}`}
                  style={{
                    transform: `translate(${point.x}px, ${point.y}px) translate(-50%, -100%)`,
                  }}
                  onClick={() => onSelect(stop.id)}
                  aria-pressed={selectedId === stop.id}
                >
                  <span
                    className="atlas-pin-drop"
                    style={{
                      transitionDelay: showPins ? `${index * 90 + (dest ? 180 : 0)}ms` : "0ms",
                    }}
                  >
                    <img
                      className="atlas-skyline"
                      src={`/brand/cities/${stop.skyline}`}
                      alt=""
                      width={72}
                      height={36}
                    />
                    <span className="atlas-pin-label">{stop.name[locale]}</span>
                    <img
                      className="atlas-pin-mark"
                      src={pinSrc(stop.kind)}
                      alt=""
                      width={28}
                      height={28}
                    />
                  </span>
                </button>
              );
            })
          : null}
        <div className="atlas-vignette" />
        <img className="atlas-compass" src="/brand/map/compass-rose.svg" alt="" />
        <img className="atlas-waves" src="/brand/map/sea-waves.svg" alt="" />
        <img className="atlas-mountains" src="/brand/map/mountains.svg" alt="" />
        {failed ? <img className="atlas-failed" src="/brand/states/error.svg" alt="" /> : null}
      </div>
    </div>
  );
}

function maskClass(state: DrawState): string {
  if (state === "draw") return "is-play";
  if (state === "shown") return "is-done";
  return "";
}

function pinSrc(kind: AtlasStop["kind"]): string {
  if (kind === "destination") return "/brand/map/pin-destination.svg";
  if (kind === "waypoint") return "/brand/map/pin-waypoint.svg";
  return "/brand/map/pin-origin.svg";
}
