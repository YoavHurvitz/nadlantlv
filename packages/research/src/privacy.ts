import type { FamilyTree } from "./familytree.ts";

/**
 * External research uses places and years. A person's name is sent only when
 * the user has consented, and only for that search (passenger lists, Arolsen,
 * FamilySearch, JewishGen name indexes).
 */
export function collectPersonNames(tree: FamilyTree): string[] {
  const names = new Set<string>();
  for (const person of tree.people) {
    for (const part of [person.given, person.surname, person.father_name, person.mother_name]) {
      const trimmed = part?.trim();
      if (trimmed && trimmed.length >= 2) names.add(trimmed);
    }
  }
  return [...names];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function nameInQuery(query: string, names: string[]): string | null {
  for (const name of names) {
    if (name.length < 3) continue;
    if (/[A-Za-z]/.test(name)) {
      const pattern = new RegExp(`(^|[^A-Za-z])${escapeRegExp(name)}([^A-Za-z]|$)`, "i");
      if (pattern.test(query)) return name;
    } else if (query.includes(name)) return name;
  }
  return null;
}

export function assertPlaceYearQuery(
  query: string,
  names: string[],
  consentNameSearch: boolean,
): void {
  const hit = nameInQuery(query, names);
  if (hit && !consentNameSearch) {
    throw new Error(
      `Research query includes a person's name ("${hit}") without consent. Search by place and year, or ask the user before a name search.`,
    );
  }
}
