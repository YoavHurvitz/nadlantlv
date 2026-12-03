"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { parseJourneyForm, type JourneyPlaceKind } from "@fj/db/form";

import { Button } from "@/components/ui/button";

const KINDS: JourneyPlaceKind[] = ["origin", "transit", "residence", "arrival"];

type StopView = { place: string; year: number | null; note: string | null };

export function JourneyForm({ familyId }: { familyId?: string | null }) {
  const t = useTranslations("Journey");
  const locale = useLocale();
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
  const [queued, setQueued] = useState(false);
  const [stops, setStops] = useState<StopView[] | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const payload = {
      preferredLang: locale === "en" ? "en" : "he",
      familyId: familyId ?? undefined,
      person: { given, surname, birthYear: birthYear || undefined },
      places: [
        { place: origin, year: originYear || undefined, kind: "origin" as const },
        { place: arrival, year: arrivalYear || undefined, kind: "arrival" as const },
      ].filter((place) => place.place.trim()),
      oralHistory: oral,
      consentNameSearch: consent,
    };
    const parsed = parseJourneyForm(payload);
    if (!parsed.ok) {
      setStops(null);
      setQueued(false);
      setError(parsed.errors[0] ?? t("error"));
      return;
    }
    const response = await fetch("/api/journey", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as {
      error?: string;
      unplaced?: string[];
      stops?: StopView[];
    } | null;
    if (!response.ok || !body?.stops) {
      setQueued(false);
      setError(body?.error ?? t("error"));
      return;
    }
    setQueued(true);
    setError(body.unplaced?.length ? t("unplaced", { places: body.unplaced.join(", ") }) : null);
    setStops(body.stops);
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
      {queued ? <p className="studio-muted text-sm">{t("queued")}</p> : null}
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
