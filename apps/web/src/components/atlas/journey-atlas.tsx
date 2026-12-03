"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks, sized in CSS */

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { mainStops, routeThrough } from "@/lib/atlas-route";
import type { AtlasCoord, AtlasDemo, AtlasLang, AtlasPlace, AtlasStop } from "@/lib/atlas-types";

import { RouteQuestion } from "@/components/research/route-question";

import { AtlasMap } from "./atlas-map";

const INK_MS = 2400;
const ROUTE_MS = 1800;
const PIN_MS = 700;

type Phase = "build" | "ink" | "main" | "second" | "pins" | "done";

type Props = {
  demo: AtlasDemo;
  locale: AtlasLang;
};

export function JourneyAtlas({ demo, locale }: Props) {
  const t = useTranslations("Atlas");
  const [stops, setStops] = useState(demo.stops);
  const [main, setMain] = useState<AtlasCoord[]>(demo.main);
  const [tail, setTail] = useState<AtlasCoord[] | null>(null);
  const [tailToken, setTailToken] = useState(0);
  const [phase, setPhase] = useState<Phase>("build");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const current = timers.current;
    return () => {
      for (const id of current) window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    document.getElementById(`atlas-stop-${selectedId}`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const ordered = useMemo(() => orderStops(stops), [stops]);
  const years = useMemo(
    () => [...ordered].sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999)),
    [ordered],
  );
  const playing = phase !== "build";
  const showPins = phase === "build" || phase === "pins" || phase === "done";
  const mainState = phase === "ink" ? "hidden" : phase === "main" ? "draw" : "shown";
  const secondState =
    phase === "ink" || phase === "main" ? "hidden" : phase === "second" ? "draw" : "shown";

  function clearTimers() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }

  function play() {
    clearTimers();
    setTail(null);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || mainStops(stops).length < 2) {
      setPhase("done");
      return;
    }
    setPhase("ink");
    const hasSecond = Boolean(demo.second?.length);
    const secondAt = INK_MS + ROUTE_MS;
    const pinsAt = secondAt + (hasSecond ? ROUTE_MS : 0);
    const doneAt = pinsAt + PIN_MS + ordered.length * 90;
    timers.current = [
      window.setTimeout(() => setPhase("main"), INK_MS),
      window.setTimeout(() => setPhase(hasSecond ? "second" : "pins"), secondAt),
      window.setTimeout(() => setPhase("pins"), pinsAt),
      window.setTimeout(() => setPhase("done"), doneAt),
    ];
  }

  function addPlace(place: AtlasPlace) {
    if (stops.some((stop) => stop.lng === place.lng && stop.lat === place.lat)) return;
    clearTimers();
    const previous = mainStops(stops);
    const destination = previous[previous.length - 1];
    const anchor = previous[previous.length - 2];
    const added: AtlasStop = {
      id: `added-${place.id}-${stops.length}`,
      name: place.name,
      lng: place.lng,
      lat: place.lat,
      year: null,
      kind: "waypoint",
      skyline: place.skyline,
    };
    const next = [...stops];
    const destIndex = next.findIndex((stop) => stop.kind === "destination");
    next.splice(destIndex < 0 ? next.length : destIndex, 0, added);
    setStops(next);
    setSelectedId(added.id);
    setPhase("build");
    if (!anchor || !destination) {
      setMain(routeThrough(mainStops(next), demo.bend));
      setTail(null);
      return;
    }
    const base = tail ? joinPrefix(main, tail) : main;
    const split = nearestIndex(base, [anchor.lng, anchor.lat]);
    const prefix = base.slice(0, split + 1);
    const drawn = routeThrough(
      [
        { lng: anchor.lng, lat: anchor.lat },
        { lng: added.lng, lat: added.lat },
        { lng: destination.lng, lat: destination.lat },
      ],
      demo.bend,
    );
    setMain(prefix);
    setTail(drawn);
    setTailToken((value) => value + 1);
    const finished = joinPrefix(prefix, drawn);
    timers.current = [
      window.setTimeout(() => {
        setMain(finished);
        setTail(null);
      }, ROUTE_MS),
    ];
  }

  function onAdd(event: FormEvent) {
    event.preventDefault();
    const query = draft.trim();
    if (!query) return;
    const place = demo.places.find((item) =>
      Object.values(item.name).some(
        (name) => name.toLocaleLowerCase() === query.toLocaleLowerCase(),
      ),
    );
    if (place) addPlace(place);
    else setNotes((current) => (current.includes(query) ? current : [...current, query]));
    setDraft("");
  }

  const name = demo.person[locale];

  return (
    <div className="atlas" lang={locale} dir={locale === "he" ? "rtl" : "ltr"}>
      <div className="atlas-stage">
        <AtlasMap
          main={main}
          second={demo.second}
          tail={tail}
          tailToken={tailToken}
          stops={ordered}
          locale={locale}
          ink={phase === "ink"}
          mainState={mainState}
          secondState={secondState}
          showPins={showPins}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        <ol className="atlas-years" aria-label={t("years")}>
          {years.map((stop) => (
            <li key={stop.id}>
              <span className="atlas-year">{stop.year ?? "—"}</span>
              <span className="atlas-year-name">{stop.name[locale]}</span>
            </li>
          ))}
        </ol>
      </div>
      <aside className="atlas-sheet" data-testid="atlas-sheet">
        <div className="atlas-sheet-top">
          <Link href="/" className="atlas-wordmark">
            {t("home")}
          </Link>
          <nav className="atlas-lang" aria-label={t("language")}>
            <Link
              href="/journey/map"
              locale="he"
              hrefLang="he"
              lang="he"
              aria-current={locale === "he" ? "page" : undefined}
            >
              עברית
            </Link>
            <Link
              href="/journey/map"
              locale="ru"
              hrefLang="ru"
              lang="ru"
              aria-current={locale === "ru" ? "page" : undefined}
            >
              Русский
            </Link>
            <Link
              href="/journey/map"
              locale="en"
              hrefLang="en"
              lang="en"
              aria-current={locale === "en" ? "page" : undefined}
            >
              English
            </Link>
          </nav>
        </div>
        <p className="mk-latin atlas-latin">Misham Kan · a family atlas</p>
        <img className="atlas-cartouche" src="/brand/map/cartouche.svg" alt="" />
        <p className="atlas-demo">{t("demo")}</p>
        <h1 className="atlas-title">{phase === "done" ? t("caption", { name }) : t("title")}</h1>
        <p className="atlas-body">{phase === "build" ? t("body") : t("representative")}</p>
        {mainStops(stops).length < 2 ? (
          <img className="atlas-empty" src="/brand/states/empty.svg" alt={t("empty")} />
        ) : null}
        <h2 className="atlas-stops-title">{t("stops")}</h2>
        <ol className="atlas-stops">
          {ordered.map((stop) => (
            <li key={stop.id} id={`atlas-stop-${stop.id}`}>
              <button
                type="button"
                className={selectedId === stop.id ? "is-selected" : undefined}
                onClick={() => setSelectedId(stop.id)}
              >
                <img src={`/brand/cities/${stop.skyline}`} alt="" width={64} height={32} />
                <span>
                  <strong>{stop.name[locale]}</strong>
                  <small>
                    {stop.year ? `${stop.year} · ` : ""}
                    {stop.kind === "second-origin" ? t("second") : kindLabel(stop.kind, locale)}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ol>
        {notes.length ? (
          <ul className="atlas-notes">
            {notes.map((note) => (
              <li key={note}>
                {note}
                <span>{t("unplaced")}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="atlas-legend">
          <img src="/brand/map/route-waypoints.svg" alt="" width={72} height={28} />
          <span>{t("representative")}</span>
        </div>
        {phase === "build" ? (
          <form className="atlas-add" onSubmit={onAdd}>
            <label>
              <span>{t("add")}</span>
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t("place")}
              />
            </label>
            <div className="atlas-chips">
              {demo.places
                .filter(
                  (place) =>
                    !stops.some((stop) => stop.lng === place.lng && stop.lat === place.lat),
                )
                .map((place) => (
                  <button key={place.id} type="button" onClick={() => addPlace(place)}>
                    {place.name[locale]}
                  </button>
                ))}
            </div>
          </form>
        ) : null}
        <RouteQuestion />
        <div className="atlas-actions">
          {phase === "build" ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={play}
              data-testid="atlas-play"
            >
              {t("play")}
            </button>
          ) : null}
          {phase === "done" ? (
            <Link href="/upload" className="btn btn-primary">
              {t("photos")}
            </Link>
          ) : null}
          {playing ? (
            <button type="button" className="btn btn-secondary" onClick={play}>
              {t("replay")}
            </button>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

function orderStops(stops: AtlasStop[]): AtlasStop[] {
  const destination = stops.filter((stop) => stop.kind === "destination");
  const second = stops.filter((stop) => stop.kind === "second-origin");
  const rest = stops.filter((stop) => stop.kind !== "destination" && stop.kind !== "second-origin");
  return [...rest, ...second, ...destination];
}

function nearestIndex(line: AtlasCoord[], point: AtlasCoord): number {
  let best = 0;
  let score = Number.POSITIVE_INFINITY;
  line.forEach((coord, index) => {
    const distance = (coord[0] - point[0]) ** 2 + (coord[1] - point[1]) ** 2;
    if (distance < score) {
      score = distance;
      best = index;
    }
  });
  return best;
}

function joinPrefix(prefix: AtlasCoord[], tail: AtlasCoord[]): AtlasCoord[] {
  if (!prefix.length) return tail;
  if (!tail.length) return prefix;
  return [...prefix, ...tail.slice(1)];
}

function kindLabel(kind: AtlasStop["kind"], locale: AtlasLang): string {
  const labels = {
    he: { origin: "משם", waypoint: "תחנה", destination: "לכאן", "second-origin": "מוצא נוסף" },
    en: {
      origin: "From",
      waypoint: "Stop",
      destination: "Arrival",
      "second-origin": "Second origin",
    },
    ru: {
      origin: "Оттуда",
      waypoint: "Остановка",
      destination: "Сюда",
      "second-origin": "Второе начало",
    },
  } as const;
  return labels[locale][kind];
}
