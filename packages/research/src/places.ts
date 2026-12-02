/**
 * Resolve a place name to Wikidata: coordinates, names, and the Wikipedia articles to read next.
 * Adapted from family-migration-story `places.py`. Send the place only, never a person's name.
 * Default language is Hebrew, then English.
 */
import { fetchJson, type HttpOptions } from "./http.ts";

const API = "https://www.wikidata.org/w/api.php";
const LANGS = [
  "he",
  "en",
  "yi",
  "lad",
  "ar",
  "ru",
  "pl",
  "de",
  "tr",
  "el",
  "ro",
  "uk",
  "fa",
  "fr",
  "es",
  "it",
  "hu",
];

export type PlaceHit = {
  qid: string;
  label: string | null;
  description: string | null;
  coords: [number, number] | null;
  names: Record<string, string>;
  wikipedia: Record<string, string>;
  commonsCategory: string | null;
};

type WikidataEntity = {
  labels?: Record<string, { value?: string }>;
  descriptions?: Record<string, { value?: string }>;
  aliases?: Record<string, { value?: string }[]>;
  sitelinks?: Record<string, { title?: string }>;
  claims?: Record<string, WikidataClaim[]>;
};

type WikidataClaim = {
  mainsnak?: { datavalue?: { value?: unknown } };
};

function claimValues(entity: WikidataEntity, pid: string): unknown[] {
  const claims = entity.claims?.[pid] ?? [];
  const values: unknown[] = [];
  for (const claim of claims) {
    const value = claim.mainsnak?.datavalue?.value;
    if (value !== undefined) values.push(value);
  }
  return values;
}

export function parsePlaceEntity(qid: string, entity: WikidataEntity, lang = "he"): PlaceHit {
  const label = entity.labels?.[lang]?.value ?? entity.labels?.en?.value ?? null;
  const description = entity.descriptions?.[lang]?.value ?? entity.descriptions?.en?.value ?? null;
  const coord = claimValues(entity, "P625").find(
    (value): value is { longitude: number; latitude: number } =>
      Boolean(value && typeof value === "object" && "longitude" in value && "latitude" in value),
  );
  const names: Record<string, string> = {};
  for (const [code, entry] of Object.entries(entity.labels ?? {})) {
    if (entry.value) names[code] = entry.value;
  }
  const wikipedia: Record<string, string> = {};
  for (const [site, link] of Object.entries(entity.sitelinks ?? {})) {
    if (!site.endsWith("wiki") || site === "commonswiki" || !link.title) continue;
    const code = site.slice(0, -4);
    if (!LANGS.includes(code) && code !== lang) continue;
    wikipedia[code] =
      `https://${code}.wikipedia.org/wiki/${encodeURIComponent(link.title.replace(/ /g, "_"))}`;
  }
  const commons =
    claimValues(entity, "P373").find((value): value is string => typeof value === "string") ?? null;
  return {
    qid,
    label,
    description,
    coords: coord ? [round(coord.longitude), round(coord.latitude)] : null,
    names,
    wikipedia,
    commonsCategory: commons,
  };
}

function round(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export async function lookupPlace(
  nameOrQid: string,
  options: HttpOptions & { lang?: string; limit?: number } = {},
): Promise<PlaceHit[]> {
  const lang = options.lang ?? "he";
  const limit = options.limit ?? 5;
  if (nameOrQid.startsWith("Q") && /^Q\d+$/.test(nameOrQid)) {
    const data = (await fetchJson(
      `${API}?${new URLSearchParams({ action: "wbgetentities", ids: nameOrQid, props: "labels|descriptions|claims|sitelinks", languages: LANGS.join("|"), format: "json" })}`,
      options,
    )) as { entities?: Record<string, WikidataEntity> };
    const entity = data.entities?.[nameOrQid];
    return entity ? [parsePlaceEntity(nameOrQid, entity, lang)] : [];
  }
  const seen: string[] = [];
  for (const searchLang of [lang, "en"]) {
    const data = (await fetchJson(
      `${API}?${new URLSearchParams({ action: "wbsearchentities", search: nameOrQid, language: searchLang, uselang: lang, type: "item", limit: String(limit), format: "json" })}`,
      options,
    )) as { search?: { id: string }[] };
    for (const hit of data.search ?? []) {
      if (!seen.includes(hit.id)) seen.push(hit.id);
    }
  }
  if (!seen.length) return [];
  const ids = seen.slice(0, limit);
  const data = (await fetchJson(
    `${API}?${new URLSearchParams({ action: "wbgetentities", ids: ids.join("|"), props: "labels|descriptions|claims|sitelinks", languages: LANGS.join("|"), format: "json" })}`,
    options,
  )) as { entities?: Record<string, WikidataEntity> };
  return ids
    .filter((id) => data.entities?.[id])
    .map((id) => parsePlaceEntity(id, data.entities![id]!, lang));
}
