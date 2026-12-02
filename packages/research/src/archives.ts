/**
 * Digitised libraries with keyless APIs, plus search links for diaspora-to-Israel archives.
 * Adapted from family-migration-story `archives.py`.
 * Europeana is called only with EUROPEANA_API_KEY. The public demo key is refused.
 */
import { fetchJson, type HttpOptions } from "./http.ts";

export type ArchiveHit = {
  source: "internet-archive" | "europeana";
  year: string | null;
  title: string;
  kind: string | null;
  language: string | null;
  url: string;
};

export type ArchiveLink = {
  name: string;
  url: string;
  /** Name-indexed collections. Open these only after the user consents. */
  nameSearch: boolean;
};

const DEMO_KEY = "api2demo";

export function europeanaSearchUrl(
  query: string,
  limit: number,
  apiKey: string | undefined,
): string {
  if (!apiKey?.trim()) throw new Error("EUROPEANA_API_KEY is not set");
  if (apiKey.trim() === DEMO_KEY)
    throw new Error(
      "Refusing the Europeana public demo key. Set EUROPEANA_API_KEY to an application key.",
    );
  const params = new URLSearchParams({
    wskey: apiKey.trim(),
    query,
    rows: String(limit),
    profile: "minimal",
  });
  return `https://api.europeana.eu/record/v2/search.json?${params}`;
}

export function internetArchiveSearchUrl(query: string, limit: number): string {
  const params = new URLSearchParams({ q: query, rows: String(limit), output: "json" });
  params.append("fl[]", "identifier");
  params.append("fl[]", "title");
  params.append("fl[]", "date");
  params.append("fl[]", "mediatype");
  params.append("fl[]", "language");
  params.append("fl[]", "creator");
  return `https://archive.org/advancedsearch.php?${params}`;
}

export function parseInternetArchive(payload: unknown): ArchiveHit[] {
  const docs =
    (payload as { response?: { docs?: Record<string, unknown>[] } }).response?.docs ?? [];
  return docs
    .filter((doc) => typeof doc.identifier === "string")
    .map((doc) => ({
      source: "internet-archive" as const,
      year: typeof doc.date === "string" ? doc.date.slice(0, 4) : null,
      title: String(doc.title ?? "")
        .replace(/\s+/g, " ")
        .slice(0, 180),
      kind: typeof doc.mediatype === "string" ? doc.mediatype : null,
      language: typeof doc.language === "string" ? doc.language : null,
      url: `https://archive.org/details/${doc.identifier}`,
    }));
}

export function parseEuropeana(payload: unknown): ArchiveHit[] {
  const items = (payload as { items?: Record<string, unknown>[] }).items ?? [];
  return items.map((item) => ({
    source: "europeana" as const,
    year: Array.isArray(item.year) ? String(item.year[0] ?? "") || null : null,
    title: Array.isArray(item.title) ? String(item.title[0] ?? "") : "",
    kind: typeof item.type === "string" ? item.type : null,
    language: Array.isArray(item.language) ? item.language.slice(0, 2).join(",") : null,
    url: typeof item.guid === "string" ? item.guid.split("?")[0]! : "",
  }));
}

/** Links for archives that have no keyless API, or that are searched by hand. */
export function diasporaArchiveLinks(query: string): ArchiveLink[] {
  const q = encodeURIComponent(query);
  return [
    { name: "JewishGen", url: `https://www.jewishgen.org/databases/`, nameSearch: true },
    {
      name: "Yad Vashem — Pages of Testimony and documents",
      url: `https://yvng.yadvashem.org/`,
      nameSearch: true,
    },
    { name: "Israel State Archives", url: `https://www.archives.gov.il/en/`, nameSearch: false },
    {
      name: "Central Zionist Archives",
      url: `https://www.zionistarchives.org.il/en/`,
      nameSearch: false,
    },
    { name: "JDC Archives", url: `https://archives.jdc.org/`, nameSearch: true },
    {
      name: "Arolsen Archives",
      url: `https://collections.arolsen-archives.org/en/search/`,
      nameSearch: true,
    },
    {
      name: "Ellis Island / Statue of Liberty passenger search",
      url: `https://www.statueofliberty.org/discover/passenger-ship-search/`,
      nameSearch: true,
    },
    {
      name: "Wikimedia Commons",
      url: `https://commons.wikimedia.org/w/index.php?search=${q}&title=Special:MediaSearch&type=image`,
      nameSearch: false,
    },
    {
      name: "Natural Earth (public-domain basemap)",
      url: "https://www.naturalearthdata.com/",
      nameSearch: false,
    },
    {
      name: "Internet Archive",
      url: `https://archive.org/search.php?query=${q}`,
      nameSearch: false,
    },
    {
      name: "HathiTrust full text",
      url: `https://babel.hathitrust.org/cgi/ls?q1=${q};anyall1=phrase;lmt=ft`,
      nameSearch: false,
    },
    {
      name: "Wikipedia",
      url: `https://en.wikipedia.org/w/index.php?search=${q}`,
      nameSearch: false,
    },
    {
      name: "YIVO Encyclopedia",
      url: `https://yivoencyclopedia.org/search?q=${q}`,
      nameSearch: false,
    },
  ];
}

export async function searchInternetArchive(
  query: string,
  options: HttpOptions & { limit?: number } = {},
): Promise<ArchiveHit[]> {
  const payload = await fetchJson(internetArchiveSearchUrl(query, options.limit ?? 8), options);
  return parseInternetArchive(payload);
}

export async function searchEuropeana(
  query: string,
  options: HttpOptions & { limit?: number; apiKey?: string } = {},
): Promise<ArchiveHit[]> {
  const url = europeanaSearchUrl(
    query,
    options.limit ?? 8,
    options.apiKey ?? process.env.EUROPEANA_API_KEY,
  );
  const payload = await fetchJson(url, options);
  return parseEuropeana(payload);
}
