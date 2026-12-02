"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { journeyFormToRows, parseJourneyForm, type JourneyPlaceKind } from "@fj/db/form";

import { Button } from "@/components/ui/button";

const KINDS: JourneyPlaceKind[] = ["origin", "transit", "residence", "arrival"];

type StopView = { place: string; year: number | null; note: string | null };

export function JourneyForm() {
  const t = useTranslations("Journey");
  const [given, setGiven] = useState("");
  const [surname, setSurname] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [origin, setOrigin] = useState("");
  const [originYear, setOriginYear] = useState("");
  const [arrival, setArrival] = useState("");
  const [arrivalYear, setArrivalYear] = useState("");
  const [oral, setOral] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stops, setStops] = useState<StopView[] | null>(null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = parseJourneyForm({
      person: { given, surname, birthYear: birthYear || undefined },
      places: [
        { place: origin, year: originYear || undefined, kind: "origin" },
        { place: arrival, year: arrivalYear || undefined, kind: "arrival" },
      ].filter((place) => place.place.trim()),
      oralHistory: oral,
      consentNameSearch: consent,
    });
    if (!parsed.ok) {
      setStops(null);
      setError(parsed.errors[0] ?? t("error"));
      return;
    }
    const rows = journeyFormToRows("preview", parsed.value);
    setError(rows.unplaced.length ? t("unplaced", { places: rows.unplaced.join(", ") }) : null);
    setStops(
      rows.journeyStops.map((stop) => ({
        place: stop.place_name,
        year: stop.year,
        note: stop.note,
      })),
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span>{t("given")}</span>
          <input
            className="studio-field"
            value={given}
            onChange={(event) => setGiven(event.target.value)}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          <span>{t("surname")}</span>
          <input
            className="studio-field"
            value={surname}
            onChange={(event) => setSurname(event.target.value)}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span>{t("birthYear")}</span>
          <input
            className="studio-field"
            inputMode="numeric"
            value={birthYear}
            onChange={(event) => setBirthYear(event.target.value)}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span>{t("origin")}</span>
          <input
            className="studio-field"
            value={origin}
            onChange={(event) => setOrigin(event.target.value)}
            required
          />
        </label>
        <label className="space-y-1 text-sm">
          <span>{t("originYear")}</span>
          <input
            className="studio-field"
            inputMode="numeric"
            value={originYear}
            onChange={(event) => setOriginYear(event.target.value)}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span>{t("arrival")}</span>
          <input
            className="studio-field"
            value={arrival}
            onChange={(event) => setArrival(event.target.value)}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span>{t("arrivalYear")}</span>
          <input
            className="studio-field"
            inputMode="numeric"
            value={arrivalYear}
            onChange={(event) => setArrivalYear(event.target.value)}
          />
        </label>
      </div>
      <label className="block space-y-1 text-sm">
        <span>{t("oral")}</span>
        <textarea
          className="studio-field"
          rows={3}
          value={oral}
          onChange={(event) => setOral(event.target.value)}
        />
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
        />
        <span>{t("consent")}</span>
      </label>
      <p className="studio-muted text-sm">
        {t("kinds")}: {KINDS.join(", ")}
      </p>
      <Button type="submit">{t("submit")}</Button>
      {error ? <p className="studio-muted text-sm">{error}</p> : null}
      {stops ? (
        <ul className="space-y-1 text-sm">
          {stops.map((stop) => (
            <li key={`${stop.place}-${stop.year}`}>
              {stop.place}
              {stop.year ? ` · ${stop.year}` : ""}
              {stop.note ? ` · ${stop.note}` : ""}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
