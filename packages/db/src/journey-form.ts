/**
 * What the web app can collect when there is no GEDCOM file:
 * one person, the places they lived or passed through, and the years.
 * Hebrew or English text is fine. preferredLang defaults to Hebrew.
 */
import type { FamilyTree } from "@fj/research";
import { mapFamilyTree, type FamilyRows } from "./map.ts";

export type JourneyPlaceKind = "origin" | "transit" | "residence" | "arrival";

export type JourneyForm = {
  preferredLang: "he" | "en";
  consentNameSearch: boolean;
  person: {
    given: string;
    surname?: string;
    sex?: "M" | "F";
    birthYear?: number;
  };
  places: {
    place: string;
    year?: number;
    yearEnd?: number;
    kind: JourneyPlaceKind;
  }[];
  oralHistory?: string;
};

export type JourneyFormResult = { ok: true; value: JourneyForm } | { ok: false; errors: string[] };

const KINDS = new Set<JourneyPlaceKind>(["origin", "transit", "residence", "arrival"]);

export function parseJourneyForm(input: unknown): JourneyFormResult {
  const errors: string[] = [];
  const raw = (input ?? {}) as Record<string, unknown>;
  const person = (raw.person ?? {}) as Record<string, unknown>;
  const given = typeof person.given === "string" ? person.given.trim() : "";
  if (!given) errors.push("person.given is required");
  const surname = typeof person.surname === "string" ? person.surname.trim() : undefined;
  const sex = person.sex === "M" || person.sex === "F" ? person.sex : undefined;
  if (person.sex != null && !sex) errors.push("person.sex must be M or F");
  const birthYear = optionalYear(person.birthYear, "person.birthYear", errors);
  const preferredLang =
    raw.preferredLang == null || raw.preferredLang === "he"
      ? "he"
      : raw.preferredLang === "en"
        ? "en"
        : null;
  if (!preferredLang) errors.push("preferredLang must be he or en");
  const placesRaw = Array.isArray(raw.places) ? raw.places : [];
  if (!placesRaw.length) errors.push("at least one place is required");
  const places: JourneyForm["places"] = [];
  placesRaw.forEach((entry, index) => {
    const row = (entry ?? {}) as Record<string, unknown>;
    const place = typeof row.place === "string" ? row.place.trim() : "";
    if (!place) errors.push(`places[${index}].place is required`);
    const kind = row.kind as JourneyPlaceKind;
    if (!KINDS.has(kind))
      errors.push(`places[${index}].kind must be origin, transit, residence, or arrival`);
    const year = optionalYear(row.year, `places[${index}].year`, errors);
    const yearEnd = optionalYear(row.yearEnd, `places[${index}].yearEnd`, errors);
    if (year && yearEnd && yearEnd < year) errors.push(`places[${index}].yearEnd is before year`);
    if (place && KINDS.has(kind)) places.push({ place, kind, year, yearEnd });
  });
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      preferredLang: preferredLang!,
      consentNameSearch: raw.consentNameSearch === true,
      person: { given, surname: surname || undefined, sex, birthYear },
      places,
      oralHistory:
        typeof raw.oralHistory === "string" && raw.oralHistory.trim()
          ? raw.oralHistory.trim()
          : undefined,
    },
  };
}

function optionalYear(value: unknown, label: string, errors: string[]): number | undefined {
  if (value == null || value === "") return undefined;
  const year =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d{4}$/.test(value)
        ? Number(value)
        : NaN;
  if (!Number.isInteger(year) || year < 1700 || year > 2100) {
    errors.push(`${label} must be a year from 1700 to 2100`);
    return undefined;
  }
  return year;
}

export function journeyFormToFamilyTree(form: JourneyForm): FamilyTree {
  const birth = form.places.find((place) => place.kind === "origin") ?? form.places[0];
  return {
    subject: "p0",
    source: { type: "user journey form", file: null, imported: null },
    people: [
      {
        id: "p0",
        given: form.person.given,
        surname: form.person.surname ?? null,
        sex: form.person.sex ?? null,
        birth: {
          date: form.person.birthYear
            ? String(form.person.birthYear)
            : birth?.year
              ? String(birth.year)
              : null,
          place: birth?.place ?? null,
        },
        living: true,
        residences: form.places.slice(birth ? 1 : 0).map((place) => ({
          type: place.kind,
          place: place.place,
          date: place.year ? String(place.year) : null,
        })),
        notes: null,
      },
    ],
    events: [],
    oral_history: form.oralHistory
      ? [{ about: ["p0"], text: form.oralHistory, from: "journey form" }]
      : [],
    review: [],
  };
}

export function journeyFormToRows(familyId: string, form: JourneyForm): FamilyRows {
  const rows = mapFamilyTree(familyId, journeyFormToFamilyTree(form));
  for (const place of form.places) {
    if (place.yearEnd == null) continue;
    const stop = rows.journeyStops.find(
      (row) => row.place_name === place.place && row.year === (place.year ?? null),
    );
    if (stop) stop.note = [stop.note, `until ${place.yearEnd}`].filter(Boolean).join("; ");
  }
  return rows;
}
