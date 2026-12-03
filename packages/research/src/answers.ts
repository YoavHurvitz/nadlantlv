/**
 * Family answers to the ten questions, and the suitcase note.
 * Answers become dossier claims and place/year research targets.
 * A skipped answer invents no sentence. The suitcase stays oral history.
 *
 * External queries are place + year + a topic word. The family's sentence
 * and any person's name stay in the claim, on this machine.
 */
import type { DossierClaim, ResearchDossier } from "./dossier.ts";
import {
  indexPeople,
  researchTargets,
  type Confidence,
  type FamilyPerson,
  type FamilyTree,
  type ResearchTarget,
} from "./familytree.ts";
import { collectPersonNames, nameInQuery } from "./privacy.ts";
import {
  ORAL_HISTORY_KEY,
  QUESTION_KEYS,
  TOPIC_QUERY_WORDS,
  isAnswerQuestionKey,
  isQuestionKey,
  questionByKey,
  type AnswerQuestionKey,
  type QuestionLang,
  type QuestionTopic,
} from "./questions.ts";

export type AnswerSource = "buyer" | "grandparent" | "tree" | "research";

export type FamilyAnswer = {
  id: string;
  questionKey: AnswerQuestionKey;
  /** Local person ids, the same ids as familytree.json. Never a search query. */
  personIds: string[];
  /** Local stop id or the place label the stop was saved under. */
  stopId?: string | null;
  /** Place label for this answer. Used as the research place, not the free text. */
  placeId?: string | null;
  text?: string | null;
  audioAsset?: string | null;
  photoAsset?: string | null;
  chips?: string[];
  skipped: boolean;
  lang: QuestionLang;
  source: AnswerSource;
  createdAt: string;
  /** Citations. Without these, the claim is tradition. */
  sources?: string[];
  /** Sensitive questions default to false. Omitted means the film rules decide. */
  includeInFilm?: boolean;
  /** Year only. A day is not invented when the family knows only the year. */
  year?: number | null;
};

const SOURCES = new Set<AnswerSource>(["buyer", "grandparent", "tree", "research"]);
const LANGS = new Set<QuestionLang>(["he", "en", "ru"]);

export type AnswerParseResult =
  { ok: true; value: FamilyAnswer[] } | { ok: false; errors: string[] };

export function parseFamilyAnswers(input: unknown): AnswerParseResult {
  if (input == null) return { ok: true, value: [] };
  if (!Array.isArray(input)) return { ok: false, errors: ["answers must be a list"] };
  const errors: string[] = [];
  const value: FamilyAnswer[] = [];
  input.forEach((entry, index) => {
    const parsed = parseOne(entry, index, errors);
    if (parsed) value.push(parsed);
  });
  if (errors.length) return { ok: false, errors };
  return { ok: true, value };
}

function parseOne(entry: unknown, index: string | number, errors: string[]): FamilyAnswer | null {
  const row = (entry ?? {}) as Record<string, unknown>;
  const label = `answers[${index}]`;
  const key = typeof row.questionKey === "string" ? row.questionKey : "";
  if (!isAnswerQuestionKey(key)) {
    errors.push(`${label}.questionKey is not one of the ten, or the suitcase note`);
    return null;
  }
  const lang = row.lang === "en" || row.lang === "ru" || row.lang === "he" ? row.lang : null;
  if (!lang || !LANGS.has(lang)) errors.push(`${label}.lang must be he, en, or ru`);
  const source = SOURCES.has(row.source as AnswerSource) ? (row.source as AnswerSource) : null;
  if (!source) errors.push(`${label}.source must be buyer, grandparent, tree, or research`);
  const skipped = row.skipped === true;
  const text = cleanText(row.text);
  const chips = stringList(row.chips);
  if (skipped && (text || chips.length)) {
    errors.push(`${label} is skipped and must not carry text or chips`);
  }
  const year = optionalYear(row.year, `${label}.year`, errors);
  const sources = stringList(row.sources);
  const personIds = stringList(row.personIds);
  const includeInFilm = typeof row.includeInFilm === "boolean" ? row.includeInFilm : undefined;
  if (!lang || !source) return null;
  const sensitive = isQuestionKey(key) && questionByKey(key).sensitive === true;
  return {
    id: typeof row.id === "string" && row.id.trim() ? row.id.trim() : `a-${index}`,
    questionKey: key,
    personIds,
    stopId: cleanText(row.stopId),
    placeId: cleanText(row.placeId),
    text: skipped ? null : text,
    audioAsset: cleanText(row.audioAsset),
    photoAsset: cleanText(row.photoAsset),
    chips: skipped ? [] : chips,
    skipped,
    lang,
    source,
    createdAt:
      typeof row.createdAt === "string" && row.createdAt.trim()
        ? row.createdAt
        : new Date(0).toISOString(),
    sources,
    includeInFilm: sensitive ? includeInFilm === true : includeInFilm,
    year,
  };
}

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function optionalYear(value: unknown, label: string, errors: string[]): number | null {
  if (value == null || value === "") return null;
  const year =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d{4}$/.test(value)
        ? Number(value)
        : NaN;
  if (!Number.isInteger(year) || year < 1700 || year > 2026) {
    errors.push(`${label} must be a year from 1700 to 2026`);
    return null;
  }
  return year;
}

/**
 * Copy the tree and attach what the answers change locally:
 * the suitcase becomes oral history, a register place is not a home,
 * and a new waypoint becomes a residence the research pass can see.
 * Free text is not copied into a place name.
 */
export function foldAnswersIntoTree(tree: FamilyTree): FamilyTree {
  const next: FamilyTree = structuredClone(tree);
  const answers = next.answers ?? [];
  const people = indexPeople(next);
  const oral = next.oral_history ?? [];
  for (const answer of answers) {
    if (answer.skipped) continue;
    const person = personFor(answer, next, people);
    if (answer.questionKey === ORAL_HISTORY_KEY) {
      if (answer.text && !oral.some((item) => item.text === answer.text)) {
        oral.push({
          about: answer.personIds.length ? answer.personIds : person ? [person.id] : [],
          text: answer.text,
          from: answer.source,
        });
      }
      continue;
    }
    if (!person) continue;
    const place = answer.placeId?.trim();
    if (!place) continue;
    if (answer.questionKey === "q10_register_implications") {
      person.registry = {
        province: person.registry?.province ?? null,
        district: person.registry?.district ?? null,
        locality: place,
        cilt_hane_bsn: person.registry?.cilt_hane_bsn ?? null,
      };
      continue;
    }
    if (answer.questionKey === "q5_migrations" && !placeAlready(person, place)) {
      person.residences = person.residences ?? [];
      person.residences.push({
        type: "transit",
        place,
        date: answer.year ? String(answer.year) : null,
      });
    }
  }
  next.oral_history = oral;
  return next;
}

function personFor(
  answer: FamilyAnswer,
  tree: FamilyTree,
  people: Map<string, FamilyPerson>,
): FamilyPerson | undefined {
  const id = answer.personIds.find((personId) => people.has(personId)) ?? tree.subject;
  return people.get(id);
}

function placeAlready(person: FamilyPerson, place: string): boolean {
  if (samePlace(person.birth?.place, place) || samePlace(person.death?.place, place)) return true;
  return (person.residences ?? []).some((residence) => samePlace(residence.place, place));
}

function samePlace(left: string | null | undefined, right: string): boolean {
  return (left ?? "").trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase();
}

/**
 * Place/year targets implied by answers, merged onto the tree's own targets.
 * The query word is the topic, never the sentence the family wrote.
 * A place label that contains a person's name is kept off the query.
 */
export function mergeAnswerTargets(
  tree: FamilyTree,
  names: string[] = collectPersonNames(tree),
): { targets: ResearchTarget[]; withheld: number } {
  const base = researchTargets(tree);
  const byPlace = new Map(
    base.map((target) => [target.place, { ...target, topics: [...(target.topics ?? [])] }]),
  );
  let withheld = 0;
  for (const answer of tree.answers ?? []) {
    if (answer.skipped || answer.questionKey === ORAL_HISTORY_KEY) continue;
    if (!isQuestionKey(answer.questionKey)) continue;
    const place = answer.placeId?.trim();
    if (!place) continue;
    if (nameInQuery(place, names)) {
      withheld += 1;
      continue;
    }
    const topic = TOPIC_QUERY_WORDS[questionByKey(answer.questionKey).topic];
    const existing = byPlace.get(place);
    const year = answer.year;
    if (!existing) {
      byPlace.set(place, {
        place,
        roles: [questionByKey(answer.questionKey).topic],
        personIds: answer.personIds.length ? [...answer.personIds] : [tree.subject],
        window: year ? [year - 30, year + 20] : null,
        firstYear: year ?? null,
        topics: [topic],
      });
      continue;
    }
    if (topic && !existing.topics?.includes(topic))
      existing.topics = [...(existing.topics ?? []), topic];
    for (const personId of answer.personIds) {
      if (!existing.personIds.includes(personId)) existing.personIds.push(personId);
    }
    if (year) {
      const start = existing.window ? Math.min(existing.window[0], year - 30) : year - 30;
      const end = existing.window ? Math.max(existing.window[1], year + 20) : year + 20;
      existing.window = [start, end];
      existing.firstYear = existing.firstYear == null ? year : Math.min(existing.firstYear, year);
    }
  }
  const targets = [...byPlace.values()].sort(
    (a, b) => (a.firstYear ?? 9999) - (b.firstYear ?? 9999),
  );
  return { targets, withheld };
}

export function claimsFromAnswers(tree: FamilyTree): DossierClaim[] {
  const claims: DossierClaim[] = [];
  for (const answer of tree.answers ?? []) {
    if (answer.skipped || answer.questionKey === ORAL_HISTORY_KEY) continue;
    if (!isQuestionKey(answer.questionKey)) continue;
    const text = claimText(answer);
    if (!text) continue;
    const question = questionByKey(answer.questionKey);
    const place = answer.placeId?.trim() || placeFallback(tree, answer);
    claims.push({
      id: `c-answer-${answer.id}`,
      place,
      when: answer.year ? String(answer.year) : null,
      topic: question.topic,
      text: { he: text, en: text },
      confidence: confidenceFor(answer),
      sources: sourced(answer),
      people: answer.personIds.length ? answer.personIds : [tree.subject],
      stopId: answer.stopId ?? null,
      questionKey: answer.questionKey,
      includeInFilm: question.sensitive ? answer.includeInFilm === true : answer.includeInFilm,
    });
  }
  return claims;
}

function claimText(answer: FamilyAnswer): string | null {
  const parts = [answer.text, ...(answer.chips ?? [])].filter((part): part is string =>
    Boolean(part),
  );
  if (!parts.length) return null;
  return parts.join(" · ");
}

function sourced(answer: FamilyAnswer): string[] {
  const sources = (answer.sources ?? []).map((source) => source.trim()).filter(Boolean);
  if (sources.length) return sources;
  return [];
}

/** Tradition unless the answer carries a source. Research sources are documented. */
export function confidenceFor(answer: FamilyAnswer): Confidence {
  const sources = (answer.sources ?? []).filter((source) => source.trim());
  if (!sources.length) return "tradition";
  if (answer.source === "research") return "documented";
  return "probable";
}

function placeFallback(tree: FamilyTree, answer: FamilyAnswer): string {
  const people = indexPeople(tree);
  const person = personFor(answer, tree, people);
  return person?.birth?.place || person?.residences?.[0]?.place || "family";
}

export function attachAnswerClaims(dossier: ResearchDossier, tree: FamilyTree): ResearchDossier {
  const claims = [...dossier.claims];
  for (const claim of claimsFromAnswers(tree)) {
    if (claims.some((existing) => existing.id === claim.id)) continue;
    claims.push(claim);
  }
  const openQuestions = [...dossier.openQuestions];
  for (const line of skippedLines(tree)) {
    if (!openQuestions.includes(line)) openQuestions.push(line);
  }
  return { ...dossier, claims, openQuestions };
}

/** A skipped question is named as not told. No sentence is written in the family's place. */
export function skippedLines(tree: FamilyTree): string[] {
  const lines: string[] = [];
  for (const answer of tree.answers ?? []) {
    if (!answer.skipped || !isQuestionKey(answer.questionKey)) continue;
    const topic: QuestionTopic = questionByKey(answer.questionKey).topic;
    lines.push(`${topic}: לא סופר.`);
  }
  return lines;
}

export function answerTopicsInOrder(): QuestionTopic[] {
  return QUESTION_KEYS.map((key) => questionByKey(key).topic);
}
