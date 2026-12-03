/**
 * Screen 2.25 intake. GEDCOM stays in gedcom.ts (MIT, Fatih Kadir Akın).
 * A pasted familytree.json uses the same shape this package already checks.
 * The Turkish e-Devlet importer is not implemented.
 *
 * Names stay on the tree. Research queries are built later from place and year.
 */
import type { FamilyAnswer } from "./answers.ts";
import type { QuestionLang } from "./questions.ts";
import {
  displayName,
  generations,
  indexPeople,
  validateFamilyTree,
  yearOf,
  type FamilyEvent,
  type FamilyPerson,
  type FamilyTree,
  type ValidationResult,
} from "./familytree.ts";
import { parseGedcom } from "./gedcom.ts";
import { gazetteerLookup } from "./gazetteer.ts";
import { collectPersonNames, nameInQuery } from "./privacy.ts";

const MAX_CHARS = 1_500_000;
const MAX_PEOPLE = 2000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[ab89][0-9a-f]{3}-[0-9a-f]{12}$/;

export const TREE_ISSUE_CODES = [
  "empty",
  "too-large",
  "unreadable",
  "not-a-tree",
  "edevlet",
  "subject",
  "duplicate",
  "missing-parent",
  "death-before-birth",
  "no-birthplace",
  "no-birth-year",
  "parent-age",
  "disconnected",
  "name-in-place",
] as const;

export type TreeIssueCode = (typeof TREE_ISSUE_CODES)[number];

export type TreeIssue = {
  level: "error" | "warning";
  code: TreeIssueCode;
  /** Person id or place, for the screen to name. Not a search query. */
  who?: string;
  detail: string;
};

export type TreePreviewPerson = {
  id: string;
  name: string;
  generation: number | null;
  year: number | null;
  place: string | null;
};

export type TreePreviewPlace = {
  place: string;
  years: number[];
  mapped: boolean;
};

export type TreePreview = {
  ok: boolean;
  format: "gedcom" | "familytree.json" | null;
  source: string | null;
  filename: string | null;
  subjectId: string | null;
  peopleCount: number;
  /** Connected generations, oldest ancestor down to the youngest child. */
  generationCount: number | null;
  people: TreePreviewPerson[];
  places: TreePreviewPlace[];
  /** A year with no month or day. The screen must not invent a day. */
  keepsYearOnly: boolean;
  links: { personIds: string[]; stopId: string; place: string; year: number | null }[];
  issues: TreeIssue[];
};

export type RouteHints = {
  origin: string;
  originYear: string;
  arrival: string;
  arrivalYear: string;
  birthYear: string;
  surname: string;
  given: string;
  matched: boolean;
};

export class TreeImportError extends Error {
  readonly code: TreeIssueCode;

  constructor(code: TreeIssueCode, detail = "") {
    super(detail || code);
    this.name = "TreeImportError";
    this.code = code;
  }
}

export function looksLikeGedcom(text: string): boolean {
  const body = text.replace(/^\uFEFF/, "").trim();
  return /^0\s+HEAD\b/m.test(body) || /^0\s+@[^@]+@\s+INDI\b/m.test(body);
}

export function treeIsReadyToKeep(preview: TreePreview): boolean {
  return preview.ok && preview.peopleCount > 0;
}

/** Deterministic uuid so confirming the same tree updates one row per fact. */
export function stableAnswerId(seed: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < seed.length; i += 1) {
    h1 ^= seed.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= seed.charCodeAt(seed.length - 1 - i);
    h2 = Math.imul(h2, 0x01000193);
  }
  const hex = [h1 >>> 0, h2 >>> 0, (h1 ^ h2) >>> 0, Math.imul(h1, h2) >>> 0]
    .map((part) => part.toString(16).padStart(8, "0"))
    .join("");
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
  if (!UUID_RE.test(id)) throw new Error("stable answer id was not a uuid");
  return id;
}

export function readFamilyRecord(
  text: string,
  options: {
    file?: string;
    today?: string;
    lang: QuestionLang;
    given?: string;
    surname?: string;
    /** Included in answer ids. Use the family id when the row will be stored. */
    answerSalt?: string;
    now?: string;
  },
): {
  format: "gedcom" | "familytree.json";
  tree: FamilyTree;
  preview: TreePreview;
  hints: RouteHints;
} {
  const imported = importFamilyRecord(text, { file: options.file, today: options.today });
  const tree = imported.tree;
  const matchedId = preferSubject(tree, options.given, options.surname);
  if (matchedId) tree.subject = matchedId;
  const answers = answersFromTree(tree, {
    lang: options.lang,
    salt: options.answerSalt ?? "preview",
    now: options.now ?? new Date().toISOString(),
  });
  tree.answers = answers;
  const hints = routeHintsFromTree(tree, matchedId != null);
  const preview = previewFamilyTree(tree, {
    format: imported.format,
    filename: options.file ?? null,
    answers,
  });
  return { format: imported.format, tree, preview, hints };
}

export function importFamilyRecord(
  text: string,
  options: { file?: string; today?: string } = {},
): { format: "gedcom" | "familytree.json"; tree: FamilyTree } {
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (!clean) throw new TreeImportError("empty");
  if (clean.length > MAX_CHARS) throw new TreeImportError("too-large");
  if (clean.includes("\u0000")) throw new TreeImportError("not-a-tree");
  if (looksLikeGedcom(clean)) {
    try {
      const tree = parseGedcom(clean, { file: options.file, today: options.today });
      if (isEdevlet(tree.source?.type)) throw new TreeImportError("edevlet");
      return { format: "gedcom", tree };
    } catch (error) {
      if (error instanceof TreeImportError) throw error;
      const detail = error instanceof Error ? error.message : "";
      throw new TreeImportError(detail.includes("no individuals") ? "empty" : "unreadable", detail);
    }
  }
  if (clean.startsWith("{") || clean.startsWith("[")) {
    try {
      return {
        format: "familytree.json",
        tree: parseFamilyTreeJson(clean, options),
      };
    } catch (error) {
      if (error instanceof TreeImportError) throw error;
      throw new TreeImportError("unreadable");
    }
  }
  throw new TreeImportError("not-a-tree");
}

export function coerceFamilyTree(
  input: unknown,
  options: { file?: string; today?: string } = {},
): { ok: true; tree: FamilyTree } | { ok: false; issues: TreeIssue[] } {
  try {
    if (typeof input === "string")
      return { ok: true, tree: importFamilyRecord(input, options).tree };
    return { ok: true, tree: familyTreeFromValue(input, options) };
  } catch (error) {
    if (error instanceof TreeImportError) {
      return { ok: false, issues: [{ level: "error", code: error.code, detail: error.message }] };
    }
    return { ok: false, issues: [{ level: "error", code: "unreadable", detail: "unreadable" }] };
  }
}

export function parseFamilyTreeJson(
  text: string,
  options: { file?: string; today?: string } = {},
): FamilyTree {
  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    throw new TreeImportError("unreadable");
  }
  return familyTreeFromValue(value, options);
}

export function preferSubject(
  tree: FamilyTree,
  given?: string | null,
  surname?: string | null,
): string | null {
  const wanted = given?.trim().toLocaleLowerCase();
  if (!wanted) return null;
  const family = surname?.trim().toLocaleLowerCase() ?? "";
  const hit = tree.people.find((person) => {
    const personGiven = (person.given ?? "").trim().toLocaleLowerCase();
    if (personGiven !== wanted) return false;
    const personSurname = (person.surname ?? "").trim().toLocaleLowerCase();
    if (!family || !personSurname) return true;
    return personSurname === family;
  });
  return hit?.id ?? null;
}

/**
 * Register and marriage facts become q10 answers.
 * person_ids and stop_id are local ids and place labels. A year-only date stays a year.
 */
export function answersFromTree(
  tree: FamilyTree,
  options: { lang: QuestionLang; salt: string; now?: string },
): FamilyAnswer[] {
  const now = options.now ?? new Date().toISOString();
  const people = indexPeople(tree);
  const sourceLabel = tree.source?.type?.trim() || tree.source?.file || "family tree";
  const answers: FamilyAnswer[] = [];
  for (const [index, event] of (tree.events ?? []).entries()) {
    if (event.type !== "marriage" || !event.place?.trim()) continue;
    const place = event.place.trim();
    const dated = datePhrase(event.date, options.lang);
    const peopleIds = (event.people ?? []).filter((id) => people.has(id));
    const origins = partnerOrigins(event, people, place);
    answers.push(
      answerRow({
        seed: `${options.salt}:q10:marriage:${index}:${place}`,
        lang: options.lang,
        now,
        personIds: peopleIds.length ? peopleIds : [tree.subject],
        place,
        year: yearOf(event.date),
        text: marriageText(options.lang, place, dated.phrase, origins),
        sourceLabel,
      }),
    );
  }
  for (const person of tree.people) {
    const place = registryPlace(person);
    if (!place) continue;
    const dated = datePhrase(person.birth?.date, options.lang);
    answers.push(
      answerRow({
        seed: `${options.salt}:q10:registry:${person.id}`,
        lang: options.lang,
        now,
        personIds: [person.id],
        place,
        year: yearOf(person.birth?.date),
        text: registerText(options.lang, place, dated.phrase, person.registry?.cilt_hane_bsn),
        sourceLabel,
      }),
    );
  }
  return answers;
}

export function routeHintsFromTree(tree: FamilyTree, matched: boolean): RouteHints {
  const person = tree.people.find((item) => item.id === tree.subject);
  const origin = person?.birth?.place?.trim() ?? "";
  const originYear = yearOf(person?.birth?.date);
  const arrival = arrivalFromPerson(person, origin) ?? latestOtherPlace(tree, origin);
  return {
    origin,
    originYear: originYear ? String(originYear) : "",
    arrival: arrival?.place ?? "",
    arrivalYear: arrival?.year ? String(arrival.year) : "",
    birthYear: originYear ? String(originYear) : "",
    surname: person?.surname?.trim() ?? "",
    given: person?.given?.trim() ?? "",
    matched,
  };
}

export function previewFamilyTree(
  tree: FamilyTree,
  meta: {
    format: "gedcom" | "familytree.json";
    filename?: string | null;
    answers?: FamilyAnswer[];
  },
): TreePreview {
  const validation = validateFamilyTree(tree);
  const issues = issuesFromValidation(tree, validation);
  const names = collectPersonNames(tree);
  const gen = generations(tree);
  const spots = spottedPlaces(tree);
  for (const spot of spots) {
    if (nameInQuery(spot.place, names)) {
      issues.push({
        level: "warning",
        code: "name-in-place",
        who: spot.place,
        detail: "place label contains a person's name",
      });
    }
  }
  const people = [...tree.people]
    .map((person) => ({
      id: person.id,
      name: displayName(person),
      generation: gen.get(person.id) ?? null,
      year: yearOf(person.birth?.date),
      place: person.birth?.place?.trim() || null,
    }))
    .sort((a, b) => {
      const ag = a.generation ?? 99;
      const bg = b.generation ?? 99;
      if (ag !== bg) return bg - ag;
      return a.name.localeCompare(b.name);
    });
  const distinct = new Set([...gen.values()]);
  const answers = meta.answers ?? tree.answers ?? [];
  return {
    ok: validation.ok,
    format: meta.format,
    source: tree.source?.type ?? null,
    filename: meta.filename ?? tree.source?.file ?? null,
    subjectId: tree.subject,
    peopleCount: tree.people.length,
    generationCount: distinct.size || null,
    people: people.slice(0, 40),
    places: spots,
    keepsYearOnly: hasYearOnly(tree),
    links: answers
      .filter((item) => item.placeId && item.personIds.length)
      .map((item) => ({
        personIds: item.personIds,
        stopId: item.stopId ?? item.placeId ?? "",
        place: item.placeId ?? "",
        year: item.year ?? null,
      })),
    issues: issues.slice(0, 40),
  };
}

export function failedPreview(code: TreeIssueCode, detail = ""): TreePreview {
  return {
    ok: false,
    format: null,
    source: null,
    filename: null,
    subjectId: null,
    peopleCount: 0,
    generationCount: null,
    people: [],
    places: [],
    keepsYearOnly: false,
    links: [],
    issues: [{ level: "error", code, detail: detail || code }],
  };
}

function answerRow(input: {
  seed: string;
  lang: QuestionLang;
  now: string;
  personIds: string[];
  place: string;
  year: number | null;
  text: string;
  sourceLabel: string;
}): FamilyAnswer {
  return {
    id: stableAnswerId(input.seed),
    questionKey: "q10_register_implications",
    personIds: input.personIds,
    stopId: input.place,
    placeId: input.place,
    text: input.text,
    chips: [],
    skipped: false,
    lang: input.lang,
    source: "tree",
    createdAt: input.now,
    sources: [input.sourceLabel],
    year: input.year,
  };
}

function registryPlace(person: FamilyPerson): string | null {
  const place = [person.registry?.locality, person.registry?.district, person.registry?.province]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(", ");
  return place || null;
}

function partnerOrigins(
  event: FamilyEvent,
  people: Map<string, FamilyPerson>,
  marriagePlace: string,
): string[] {
  const origins: string[] = [];
  for (const id of event.people ?? []) {
    const place = people.get(id)?.birth?.place?.trim();
    if (!place || sameText(place, marriagePlace) || origins.some((item) => sameText(item, place)))
      continue;
    origins.push(place);
  }
  return origins;
}

function registerText(
  lang: QuestionLang,
  place: string,
  when: string | null,
  volume: string | null | undefined,
): string {
  const number = volume?.trim();
  if (lang === "he") {
    return [
      `מקום הרישום: ${place}.`,
      when,
      number ? `מספר הרישום: ${number}.` : null,
      "מקום הרישום אינו בהכרח הבית.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  if (lang === "ru") {
    return [
      `Место регистрации: ${place}.`,
      when,
      number ? `Номер: ${number}.` : null,
      "Место регистрации не всегда дом.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  return [
    `Place of registration: ${place}.`,
    when,
    number ? `Register number: ${number}.` : null,
    "A registration place is not always the home.",
  ]
    .filter(Boolean)
    .join(" ");
}

function marriageText(
  lang: QuestionLang,
  place: string,
  when: string | null,
  origins: string[],
): string {
  const originList = origins.join(", ");
  if (lang === "he") {
    return [
      `רישום נישואים. מקום: ${place}.`,
      when,
      originList ? `מוצא בני הזוג: ${originList}.` : null,
      "מקום הרישום אינו בהכרח הבית.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  if (lang === "ru") {
    return [
      `Запись о браке. Место: ${place}.`,
      when,
      originList ? `Откуда супруги: ${originList}.` : null,
      "Место регистрации не всегда дом.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  return [
    `Marriage record. Place: ${place}.`,
    when,
    originList ? `Where the spouses came from: ${originList}.` : null,
    "A registration place is not always the home.",
  ]
    .filter(Boolean)
    .join(" ");
}

function datePhrase(
  date: string | null | undefined,
  lang: QuestionLang,
): { year: number | null; phrase: string | null } {
  if (!date?.trim()) return { year: null, phrase: null };
  const value = date.trim();
  const year = yearOf(value);
  const range = value.match(/^(\d{4})\/(\d{4})$/);
  if (range) {
    const phrase =
      lang === "he"
        ? `בין ${range[1]} ל־${range[2]}.`
        : lang === "ru"
          ? `между ${range[1]} и ${range[2]}.`
          : `between ${range[1]} and ${range[2]}.`;
    return { year, phrase };
  }
  if (/^~\d{4}$/.test(value) && year) {
    const phrase =
      lang === "he" ? `בערך ${year}.` : lang === "ru" ? `около ${year}.` : `about ${year}.`;
    return { year, phrase };
  }
  if (/^\d{4}$/.test(value) && year) {
    const phrase =
      lang === "he" ? `השנה ${year}.` : lang === "ru" ? `год ${year}.` : `the year ${year}.`;
    return { year, phrase };
  }
  return { year, phrase: value };
}

function latestOtherPlace(
  tree: FamilyTree,
  origin: string,
): { place: string; year: number | null } | null {
  let best: { place: string; year: number | null } | null = null;
  for (const spot of spottedPlaces(tree)) {
    if (!spot.place || sameText(spot.place, origin)) continue;
    const year = spot.years.length ? Math.max(...spot.years) : null;
    if (!best || (year ?? -1) > (best.year ?? -1)) best = { place: spot.place, year };
  }
  return best;
}

function arrivalFromPerson(
  person: FamilyPerson | undefined,
  origin: string,
): { place: string; year: number | null } | null {
  if (!person) return null;
  const ranked: { place: string; year: number | null; rank: number }[] = [];
  for (const residence of person.residences ?? []) {
    const place = residence.place?.trim();
    if (!place || sameText(place, origin)) continue;
    const type = (residence.type ?? "").toLowerCase();
    const rank = /arriv|immi/.test(type) ? 0 : /emig/.test(type) ? 2 : 1;
    ranked.push({ place, year: yearOf(residence.date), rank });
  }
  const deathPlace = person.death?.place?.trim();
  if (deathPlace && !sameText(deathPlace, origin)) {
    ranked.push({ place: deathPlace, year: yearOf(person.death?.date), rank: 3 });
  }
  ranked.sort((a, b) => a.rank - b.rank || (b.year ?? -1) - (a.year ?? -1));
  const best = ranked[0];
  return best ? { place: best.place, year: best.year } : null;
}

function spottedPlaces(tree: FamilyTree): TreePreviewPlace[] {
  const buckets = new Map<string, { years: Set<number>; label: string }>();
  const add = (place: string | null | undefined, year: number | null) => {
    const label = place?.trim();
    if (!label) return;
    const key = label.toLocaleLowerCase();
    const bucket = buckets.get(key) ?? { years: new Set<number>(), label };
    if (year) bucket.years.add(year);
    buckets.set(key, bucket);
  };
  for (const person of tree.people) {
    add(person.birth?.place, yearOf(person.birth?.date));
    add(person.death?.place, yearOf(person.death?.date));
    add(registryPlace(person), yearOf(person.birth?.date));
    for (const residence of person.residences ?? []) {
      add(residence.place, yearOf(residence.date) ?? yearOf(person.birth?.date));
    }
  }
  for (const event of tree.events ?? []) add(event.place, yearOf(event.date));
  return [...buckets.values()].map((bucket) => ({
    place: bucket.label,
    years: [...bucket.years].sort((a, b) => a - b),
    mapped: gazetteerLookup(bucket.label) != null,
  }));
}

function hasYearOnly(tree: FamilyTree): boolean {
  const dates = [
    ...tree.people.flatMap((person) => [person.birth?.date, person.death?.date]),
    ...(tree.events ?? []).map((event) => event.date),
  ];
  return dates.some((date) =>
    Boolean(date && (/^\d{4}$/.test(date) || /^~\d{4}$/.test(date) || /^\d{4}\/\d{4}$/.test(date))),
  );
}

function issuesFromValidation(tree: FamilyTree, result: ValidationResult): TreeIssue[] {
  const named = (id: string) => {
    const person = tree.people.find((item) => item.id === id);
    return person ? displayName(person) : id;
  };
  const issues: TreeIssue[] = [];
  for (const detail of result.errors) {
    issues.push(classify(detail, "error", named));
  }
  for (const detail of result.warnings) {
    issues.push(classify(detail, "warning", named));
  }
  return issues;
}

function classify(
  detail: string,
  fallback: "error" | "warning",
  named: (id: string) => string,
): TreeIssue {
  if (detail.includes("subject id not found")) {
    return { level: "error", code: "subject", detail };
  }
  const duplicate = detail.match(/^duplicate id (\S+)/);
  if (duplicate) {
    return { level: "error", code: "duplicate", who: named(duplicate[1]!), detail };
  }
  const missing = detail.match(/^(\S+)\.(?:father|mother) -> missing/);
  if (missing) {
    return { level: "error", code: "missing-parent", who: named(missing[1]!), detail };
  }
  const death = detail.match(/^(\S+) dies before birth/);
  if (death) {
    return { level: "error", code: "death-before-birth", who: named(death[1]!), detail };
  }
  const birthplace = detail.match(/^(\S+) has no birthplace/);
  if (birthplace) {
    return { level: "warning", code: "no-birthplace", who: named(birthplace[1]!), detail };
  }
  const birthYear = detail.match(/^(\S+) has no birth year/);
  if (birthYear) {
    return { level: "warning", code: "no-birth-year", who: named(birthYear[1]!), detail };
  }
  const age = detail.match(/^(\S+): parent/);
  if (age) return { level: "warning", code: "parent-age", who: named(age[1]!), detail };
  if (detail.startsWith("not connected to the subject:")) {
    const ids = detail
      .slice("not connected to the subject:".length)
      .split(",")
      .map((id) => named(id.trim()))
      .filter(Boolean);
    return { level: "warning", code: "disconnected", who: ids.join(", "), detail };
  }
  return { level: fallback, code: fallback === "error" ? "unreadable" : "no-birthplace", detail };
}

function familyTreeFromValue(
  value: unknown,
  options: { file?: string; today?: string },
): FamilyTree {
  const root = unwrapTree(value);
  if (isEdevlet(textOf(root.source))) throw new TreeImportError("edevlet");
  const source = (root.source ?? {}) as Record<string, unknown>;
  const sourceType = textOf(source.type);
  if (isEdevlet(sourceType)) throw new TreeImportError("edevlet");
  const peopleIn = Array.isArray(root.people) ? root.people : null;
  if (!peopleIn) throw new TreeImportError("not-a-tree");
  if (peopleIn.length > MAX_PEOPLE) throw new TreeImportError("too-large");
  const people = peopleIn.map((entry, index) => personFromValue(entry, index));
  const ids = new Set(people.map((person) => person.id));
  let subject = textOf(root.subject);
  if (!subject || !ids.has(subject)) {
    const withParents = people.filter((person) => person.father || person.mother);
    const pool = withParents.length ? withParents : people;
    subject =
      [...pool].sort((a, b) =>
        (a.birth?.date ?? "")
          .replace(/^~/, "")
          .localeCompare((b.birth?.date ?? "").replace(/^~/, "")),
      )[pool.length - 1]?.id ?? null;
  }
  if (!subject) throw new TreeImportError("empty");
  const events = Array.isArray(root.events)
    ? root.events
        .slice(0, MAX_PEOPLE)
        .map(eventFromValue)
        .filter((event): event is FamilyEvent => Boolean(event))
    : [];
  return {
    subject,
    source: {
      type: sourceType || "familytree.json",
      file: textOf(source.file) || options.file?.split(/[\\/]/).pop() || null,
      imported: textOf(source.imported) || options.today || new Date().toISOString().slice(0, 10),
    },
    people,
    events,
    oral_history: [],
    review: [],
  };
}

function unwrapTree(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) return { people: value };
  if (!value || typeof value !== "object") throw new TreeImportError("not-a-tree");
  const record = value as Record<string, unknown>;
  if (Array.isArray(record.people)) return record;
  if (record.familytree && typeof record.familytree === "object") {
    return record.familytree as Record<string, unknown>;
  }
  throw new TreeImportError("not-a-tree");
}

function personFromValue(value: unknown, index: number): FamilyPerson {
  const row = (value ?? {}) as Record<string, unknown>;
  const id = textOf(row.id) || `p${index + 1}`;
  if (!/^[\p{L}\p{N}_.:-]{1,80}$/u.test(id)) throw new TreeImportError("unreadable", id);
  const birth =
    row.birth && typeof row.birth === "object" ? (row.birth as Record<string, unknown>) : {};
  const death =
    row.death && typeof row.death === "object" ? (row.death as Record<string, unknown>) : null;
  const registry =
    row.registry && typeof row.registry === "object"
      ? (row.registry as Record<string, unknown>)
      : null;
  const residences = Array.isArray(row.residences)
    ? row.residences.slice(0, 40).flatMap((entry) => {
        const residence = (entry ?? {}) as Record<string, unknown>;
        const place = textOf(residence.place);
        if (!place) return [];
        return [
          {
            type: textOf(residence.type) || "residence",
            place,
            date: textOf(residence.date),
          },
        ];
      })
    : [];
  return {
    id,
    given: textOf(row.given),
    surname: textOf(row.surname),
    sex: row.sex === "M" || row.sex === "F" ? row.sex : null,
    relation: textOf(row.relation),
    birth: { date: textOf(birth.date), place: textOf(birth.place) },
    death: death ? { date: textOf(death.date), place: textOf(death.place) } : null,
    living: typeof row.living === "boolean" ? row.living : !death,
    father: textOf(row.father),
    mother: textOf(row.mother),
    father_name: textOf(row.father_name),
    mother_name: textOf(row.mother_name),
    registry: registry
      ? {
          province: textOf(registry.province),
          district: textOf(registry.district),
          locality: textOf(registry.locality),
          cilt_hane_bsn: textOf(registry.cilt_hane_bsn),
        }
      : null,
    residences,
    notes: textOf(row.notes, 2000),
  };
}

function eventFromValue(value: unknown): FamilyEvent | null {
  const row = (value ?? {}) as Record<string, unknown>;
  const type = textOf(row.type);
  if (!type) return null;
  const people = Array.isArray(row.people)
    ? row.people.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];
  return { type, people, date: textOf(row.date), place: textOf(row.place) };
}

function textOf(value: unknown, max = 300): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "__proto__" || trimmed === "constructor") return null;
  return trimmed.slice(0, max);
}

function isEdevlet(value: string | null | undefined): boolean {
  return Boolean(value && /e-?\s?devlet|alt-üst|alt-ust/i.test(value));
}

function sameText(left: string, right: string): boolean {
  return left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase();
}
