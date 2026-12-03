"use client";

import { useId, useState } from "react";
import { gazetteerSuggest, israelSuggest, type GazetteerHit } from "@fj/film/gazetteer";
import { CrawlLine } from "@fj/design-system";

const DECADES = [
  { year: 1940, label: "שנות ה־40" },
  { year: 1950, label: "שנות ה־50" },
  { year: 1960, label: "שנות ה־60" },
  { year: 1970, label: "שנות ה־70" },
  { year: 1980, label: "שנות ה־80" },
  { year: 1990, label: "שנות ה־90" },
] as const;

export type PlaceDraft = {
  text: string;
  hit: GazetteerHit | null;
};

export type FieldsValue = {
  origin: PlaceDraft;
  when: string;
  decade: number | null;
  arrival: PlaceDraft;
  viaOn: boolean;
  via: PlaceDraft;
};

export const emptyFields = (): FieldsValue => ({
  origin: { text: "", hit: null },
  when: "",
  decade: null,
  arrival: { text: "", hit: null },
  viaOn: false,
  via: { text: "", hit: null },
});

export function yearOf(fields: FieldsValue): {
  year: number | null;
  label: string;
  error: boolean;
} {
  if (fields.decade) {
    const chip = DECADES.find((item) => item.year === fields.decade);
    return { year: fields.decade, label: chip?.label ?? String(fields.decade), error: false };
  }
  const trimmed = fields.when.trim();
  if (!trimmed) return { year: null, label: "", error: false };
  if (!/^\d{4}$/.test(trimmed)) return { year: null, label: trimmed, error: true };
  const year = Number(trimmed);
  if (year < 1700 || year > 2100) return { year: null, label: trimmed, error: true };
  return { year, label: trimmed, error: false };
}

export function FieldsCard({
  value,
  error,
  busy,
  onChange,
  onSubmit,
}: {
  value: FieldsValue;
  error: string | null;
  busy: boolean;
  onChange: (next: FieldsValue) => void;
  onSubmit: () => void;
}) {
  return (
    <form
      className="rd-card"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <PlaceField
        label="מאיפה?"
        value={value.origin}
        suggest={gazetteerSuggest}
        onChange={(origin) => onChange({ ...value, origin })}
      />
      <fieldset className="rd-when">
        <legend>מתי בערך?</legend>
        <input
          inputMode="numeric"
          maxLength={4}
          placeholder="שנה"
          value={value.when}
          aria-invalid={yearOf(value).error || undefined}
          onChange={(event) => onChange({ ...value, when: event.target.value, decade: null })}
        />
        <div className="rd-decades">
          {DECADES.map((chip) => (
            <button
              key={chip.year}
              type="button"
              aria-pressed={value.decade === chip.year}
              onClick={() => onChange({ ...value, decade: chip.year, when: "" })}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </fieldset>
      <PlaceField
        label="לאן הגיעו?"
        value={value.arrival}
        suggest={(query) => israelSuggest(query)}
        onFocusSuggest={() => israelSuggest("")}
        onChange={(arrival) => onChange({ ...value, arrival })}
      />
      {value.viaOn ? (
        <PlaceField
          label="תחנה בדרך"
          value={value.via}
          suggest={gazetteerSuggest}
          onChange={(via) => onChange({ ...value, via })}
        />
      ) : (
        <button
          type="button"
          className="rd-more"
          onClick={() => onChange({ ...value, viaOn: true })}
        >
          + עוד תחנה בדרך
        </button>
      )}
      {error ? <p className="rd-error">{error}</p> : null}
      <button className="rd-submit" type="submit" disabled={busy}>
        {busy ? <CrawlLine width={72} /> : "ציירו את הדרך"}
      </button>
    </form>
  );
}

function PlaceField({
  label,
  value,
  suggest,
  onFocusSuggest,
  onChange,
}: {
  label: string;
  value: PlaceDraft;
  suggest: (query: string) => GazetteerHit[];
  onFocusSuggest?: () => GazetteerHit[];
  onChange: (next: PlaceDraft) => void;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const hits = open ? (value.text ? suggest(value.text) : (onFocusSuggest?.() ?? [])) : [];
  return (
    <label className="rd-field">
      <span>{label}</span>
      <input
        value={value.text}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onChange={(event) => {
          const text = event.target.value;
          const match = text ? suggest(text).find((hit) => hit.label === text) : undefined;
          onChange({ text, hit: match ?? null });
          setOpen(true);
        }}
      />
      {open && hits.length ? (
        <ul id={listId} role="listbox" className="rd-suggest">
          {hits.map((hit) => (
            <li key={`${hit.name}-${hit.label}`}>
              <button
                type="button"
                role="option"
                aria-selected={value.hit?.label === hit.label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange({ text: hit.label, hit });
                  setOpen(false);
                }}
              >
                {hit.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </label>
  );
}
