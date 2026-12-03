"use client";

import { useEffect, useMemo, useState } from "react";

import { projectPoster } from "./project";

import { Link } from "@/i18n/navigation";

import { EXAMPLE_FAMILY, type RoutePlace } from "./example-family";
import { emptyFields, FieldsCard, yearOf, type FieldsValue, type PlaceDraft } from "./fields-card";
import { saveRoute } from "./route-session";
import { RouteStage } from "./route-stage";
import { routeDraw } from "./route-draw";
import { useRouteDraw } from "./use-route-draw";

import "@/styles/route-draw.css";

export function HomeRouteHero({ title, station }: { title: string; station: string }) {
  const [fieldsOpen, setFieldsOpen] = useState(false);
  const [fields, setFields] = useState<FieldsValue>(emptyFields);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [familyId, setFamilyId] = useState<string | null>(null);
  const example = useRouteDraw([...EXAMPLE_FAMILY.stops], true);
  const theirsPlaces = useMemo(() => toRoute(fields), [fields]);
  const theirs = useRouteDraw(theirsPlaces, submitted && theirsPlaces.length > 1);
  const showDraft = fieldsOpen && !submitted;
  const camera =
    submitted && theirsPlaces.length > 1
      ? theirs
      : fieldsOpen
        ? { head: { x: routeDraw.poster.w / 2, y: routeDraw.poster.h / 2 }, scale: 1 }
        : example;
  const ctaReady = example.done && !fieldsOpen && !submitted;
  const nextReady = submitted && (theirs.done || theirsPlaces.length < 2) && !busy;

  useEffect(() => {
    const open = () => {
      if (location.hash === "#fields" || /[?&]fields=1/.test(location.search)) setFieldsOpen(true);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  function submit() {
    const when = yearOf(fields);
    if (!fields.origin.text.trim() || !fields.arrival.text.trim()) {
      setError("צריך מקום יציאה ומקום הגעה.");
      return;
    }
    if (when.error) {
      setError("שנה בין 1700 ל־2100, או בחרו עשור.");
      return;
    }
    const missingPin =
      (fields.origin.text.trim() && !fields.origin.hit) ||
      (fields.arrival.text.trim() && !fields.arrival.hit);
    setError(missingPin ? "נשאיר את השם כמו שהקלדתם. בחרו עיר מהרשימה כדי לצייר נקודה." : null);
    if (!fields.origin.hit && !fields.arrival.hit) return;
    setSubmitted(true);
    setBusy(true);
    const places = payloadPlaces(fields, when.year);
    saveRoute({
      stops: theirsPlaces.map((stop) => ({
        name: stop.name,
        year: stop.year,
        place: stop.place,
        ring: stop.ring,
      })),
    });
    void fetch("/api/journey", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        preferredLang: "he",
        consentNameSearch: false,
        person: { given: "המשפחה" },
        places,
      }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("request");
        const body = (await response.json()) as { familyId?: string };
        if (body.familyId) {
          setFamilyId(body.familyId);
          saveRoute({
            familyId: body.familyId,
            stops: theirsPlaces.map((stop) => ({
              name: stop.name,
              year: stop.year,
              place: stop.place,
              ring: stop.ring,
            })),
          });
        }
      })
      .catch(() => {
        setError("הדרך נשמרה אצלכם. החיפוש ימשיך כשאפשר.");
      })
      .finally(() => setBusy(false));
  }

  return (
    <section
      className="rd-hero"
      id="hero"
      data-station={station}
      data-n="01"
      aria-labelledby="route-title"
    >
      <RouteStage
        title={title}
        badge={EXAMPLE_FAMILY.badge}
        example={example}
        theirs={submitted && theirsPlaces.length > 1 ? theirs : null}
        exampleOpacity={submitted ? 0.15 : 1}
        draftPins={showDraft ? draftPins(fields, yearOf(fields).label) : []}
        camera={{ head: camera.head, scale: camera.scale }}
      />
      {fieldsOpen && !submitted ? (
        <FieldsCard
          value={fields}
          error={error}
          busy={busy}
          onChange={setFields}
          onSubmit={submit}
        />
      ) : null}
      {error && submitted ? <p className="rd-error">{error}</p> : null}
      {ctaReady ? (
        <button className="rd-cta" type="button" onClick={() => setFieldsOpen(true)}>
          עכשיו המשפחה שלך
        </button>
      ) : null}
      {nextReady ? (
        <Link className="rd-cta" href={familyId ? `/journey/map?family=${familyId}` : "/checkout"}>
          {busy ? "מציירים את הדרך" : "בואו נמשיך"}
        </Link>
      ) : null}
    </section>
  );
}

function draftPins(fields: FieldsValue, yearLabel: string) {
  const pins = [];
  const origin = pinFrom(fields.origin, "origin", yearLabel, false);
  const via = fields.viaOn ? pinFrom(fields.via, "via", "", false) : null;
  const arrival = pinFrom(fields.arrival, "arrival", "", true);
  if (origin) pins.push(origin);
  if (via) pins.push(via);
  if (arrival) pins.push(arrival);
  return pins;
}

function pinFrom(place: PlaceDraft, id: string, year: string, ring: boolean) {
  if (!place.hit) return null;
  return {
    id,
    name: place.text || place.hit.label,
    year,
    at: projectPoster(place.hit.c[0], place.hit.c[1]),
    ring,
  };
}

function toRoute(fields: FieldsValue): RoutePlace[] {
  const when = yearOf(fields);
  const stops: RoutePlace[] = [];
  pushStop(stops, fields.origin, "origin", when.label, false);
  if (fields.viaOn) pushStop(stops, fields.via, "via", "", false);
  pushStop(stops, fields.arrival, "arrival", "", true);
  return stops;
}

function pushStop(stops: RoutePlace[], place: PlaceDraft, id: string, year: string, ring: boolean) {
  if (!place.hit) return;
  stops.push({
    id,
    name: place.text || place.hit.label,
    year,
    place: [place.hit.c[0], place.hit.c[1]],
    ring,
  });
}

function payloadPlaces(fields: FieldsValue, year: number | null) {
  const row = (place: PlaceDraft, kind: "origin" | "transit" | "arrival") => ({
    place: place.text.trim(),
    kind,
    year: year ?? undefined,
  });
  const places = [row(fields.origin, "origin")];
  if (fields.viaOn && fields.via.text.trim()) places.push(row(fields.via, "transit"));
  places.push(row(fields.arrival, "arrival"));
  return places;
}
