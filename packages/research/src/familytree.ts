/**
 * familytree.json — the intake format from family-migration-story (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * The Turkish e-Devlet importer is not ported. Trees come from GEDCOM, the journey
 * form, or a file the user already has in this shape.
 *
 * Dates: "1903-04-12", "1903", "~1849", "1849/1851".
 * Coordinates elsewhere are [longitude, latitude].
 */
import type { FamilyAnswer } from "./answers.ts";

export type Confidence = "documented" | "probable" | "tradition" | "speculative";

export type FamilyPerson = {
  id: string;
  given?: string | null;
  surname?: string | null;
  sex?: "M" | "F" | null;
  relation?: string | null;
  birth?: { date?: string | null; place?: string | null } | null;
  death?: { date?: string | null; place?: string | null } | null;
  living?: boolean;
  father?: string | null;
  mother?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  registry?: {
    province?: string | null;
    district?: string | null;
    locality?: string | null;
    cilt_hane_bsn?: string | null;
  } | null;
  residences?: { type?: string; place?: string | null; date?: string | null }[];
  notes?: string | null;
};

export type FamilyEvent = {
  type: string;
  people?: string[];
  date?: string | null;
  place?: string | null;
};

export type OralHistory = {
  about?: string[];
  text: string;
  from?: string | null;
};

export type FamilyTree = {
  subject: string;
  source?: { type?: string; file?: string | null; imported?: string | null };
  people: FamilyPerson[];
  events?: FamilyEvent[];
  oral_history?: OralHistory[];
  /** Family answers to the ten questions, plus the suitcase note. Local only. */
  answers?: FamilyAnswer[];
  review?: string[];
};

export type ValidationResult = {
  ok: boolean;
  errors: string[];
  warnings: string[];
};

export function yearOf(date: string | null | undefined): number | null {
  if (!date) return null;
  const match = String(date).match(/\d{4}/);
  return match ? Number(match[0]) : null;
}

export function displayName(person: FamilyPerson): string {
  const name = [person.given, person.surname].filter((part) => part && part.trim()).join(" ");
  return name || person.id;
}

export function indexPeople(tree: FamilyTree): Map<string, FamilyPerson> {
  return new Map(tree.people.map((person) => [person.id, person]));
}

/** 0 is the subject, positive is ancestors, negative is descendants. */
export function generations(tree: FamilyTree, people = indexPeople(tree)): Map<string, number> {
  const gen = new Map<string, number>();
  if (!people.has(tree.subject)) return gen;
  gen.set(tree.subject, 0);
  const todo = [tree.subject];
  while (todo.length) {
    const current = todo.pop()!;
    const person = people.get(current);
    if (!person) continue;
    for (const key of ["father", "mother"] as const) {
      const parentId = person[key];
      if (parentId && people.has(parentId) && !gen.has(parentId)) {
        gen.set(parentId, (gen.get(current) ?? 0) + 1);
        todo.push(parentId);
      }
    }
    for (const candidate of people.values()) {
      if (
        (candidate.father === current || candidate.mother === current) &&
        !gen.has(candidate.id)
      ) {
        gen.set(candidate.id, (gen.get(current) ?? 0) - 1);
        todo.push(candidate.id);
      }
    }
  }
  return gen;
}

export function validateFamilyTree(tree: FamilyTree): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const people = indexPeople(tree);
  if (!people.has(tree.subject)) errors.push("subject id not found in people");
  const seen = new Set<string>();
  for (const person of tree.people) {
    if (seen.has(person.id)) errors.push(`duplicate id ${person.id}`);
    seen.add(person.id);
    for (const key of ["father", "mother"] as const) {
      const parentId = person[key];
      if (parentId && !people.has(parentId))
        errors.push(`${person.id}.${key} -> missing ${parentId}`);
    }
    const birth = person.birth ?? {};
    if (!birth.place) warnings.push(`${person.id} has no birthplace`);
    if (!yearOf(birth.date)) warnings.push(`${person.id} has no birth year`);
    const birthYear = yearOf(birth.date);
    const deathYear = yearOf(person.death?.date);
    for (const key of ["father", "mother"] as const) {
      const parent = person[key] ? people.get(person[key]!) : undefined;
      const parentYear = yearOf(parent?.birth?.date);
      if (parent && birthYear && parentYear) {
        const gap = birthYear - parentYear;
        if (gap < 13 || gap > 70) {
          warnings.push(`${person.id}: parent ${parent.id} is ${gap} years older (check dates)`);
        }
      }
    }
    if (birthYear && deathYear && deathYear < birthYear)
      errors.push(`${person.id} dies before birth`);
  }
  const gen = generations(tree, people);
  const loose = tree.people.filter((person) => !gen.has(person.id)).map((person) => person.id);
  if (loose.length) warnings.push(`not connected to the subject: ${loose.join(", ")}`);
  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Share of the subject's ancestry on the birthplaces of the earliest known ancestors.
 * An unknown parent keeps half the weight on this person's own birthplace.
 */
export function ancestryOrigins(tree: FamilyTree): { place: string; share: number }[] {
  const people = indexPeople(tree);
  const share = new Map<string, number>();
  const add = (place: string, weight: number) => share.set(place, (share.get(place) ?? 0) + weight);
  const walk = (id: string, weight: number) => {
    const person = people.get(id);
    if (!person) return;
    const parents = [person.father, person.mother].filter((id): id is string =>
      Boolean(id && people.has(id)),
    );
    if (parents.length === 0) {
      add(person.birth?.place || "unknown", weight);
      return;
    }
    if (parents.length === 1) add(person.birth?.place || "unknown", weight / 2);
    for (const parentId of parents) walk(parentId, weight / 2);
  };
  if (people.has(tree.subject)) walk(tree.subject, 1);
  return [...share.entries()]
    .map(([place, value]) => ({ place, share: value }))
    .sort((a, b) => b.share - a.share);
}

export type ResearchTarget = {
  place: string;
  roles: string[];
  /** Local only. Never put these, or the people's names, into an external query. */
  personIds: string[];
  window: [number, number] | null;
  firstYear: number | null;
  /**
   * Extra place/year topic words from a family answer.
   * A topic word, never the family's sentence and never a person's name.
   */
  topics?: string[];
};

/**
 * One target per place the family record mentions, with the years they were there.
 * The window starts a generation before the first year. Names are not included.
 */
export function researchTargets(tree: FamilyTree): ResearchTarget[] {
  const buckets = new Map<
    string,
    { years: number[]; roles: Set<string>; personIds: Set<string> }
  >();
  const touch = (
    place: string | null | undefined,
    year: number | null,
    role: string,
    personId: string,
  ) => {
    if (!place?.trim()) return;
    const bucket = buckets.get(place) ?? {
      years: [],
      roles: new Set<string>(),
      personIds: new Set<string>(),
    };
    if (year) bucket.years.push(year);
    bucket.roles.add(role);
    bucket.personIds.add(personId);
    buckets.set(place, bucket);
  };
  for (const person of tree.people) {
    const birthYear = yearOf(person.birth?.date);
    touch(person.birth?.place, birthYear, "birthplace", person.id);
    const registry = person.registry;
    const registryPlace = [registry?.locality, registry?.district, registry?.province]
      .filter(Boolean)
      .join(", ");
    touch(registryPlace, birthYear, "registry (civil register, not necessarily a home)", person.id);
    for (const residence of person.residences ?? []) {
      touch(
        residence.place,
        yearOf(residence.date) ?? birthYear,
        residence.type || "residence",
        person.id,
      );
    }
  }
  for (const event of tree.events ?? []) {
    if (event.place) {
      const personId = event.people?.[0] ?? tree.subject;
      touch(event.place, yearOf(event.date), event.type || "event", personId);
    }
  }
  const targets: ResearchTarget[] = [];
  for (const [place, bucket] of buckets) {
    const years = bucket.years.filter((year) => Number.isFinite(year));
    targets.push({
      place,
      roles: [...bucket.roles].sort(),
      personIds: [...bucket.personIds].sort(),
      window: years.length ? [Math.min(...years) - 30, Math.max(...years) + 20] : null,
      firstYear: years.length ? Math.min(...years) : null,
    });
  }
  targets.sort((a, b) => (a.firstYear ?? 9999) - (b.firstYear ?? 9999));
  return targets;
}

/** Place and year phrases only. Safe to send out when name consent is off. */
export function queriesForTarget(target: ResearchTarget): string[] {
  const span = target.window ? `${target.window[0]}-${target.window[1]}` : "";
  const place = target.place;
  const queries = [
    [place, span, "Jewish community"].filter(Boolean).join(" "),
    [place, span, "emigration"].filter(Boolean).join(" "),
  ];
  for (const topic of target.topics ?? []) {
    const word = topic.trim();
    if (!word) continue;
    const query = [place, span, word].filter(Boolean).join(" ");
    if (!queries.includes(query)) queries.push(query);
  }
  return queries;
}

export function researchQueries(tree: FamilyTree): string[] {
  return researchTargets(tree).flatMap(queriesForTarget);
}
