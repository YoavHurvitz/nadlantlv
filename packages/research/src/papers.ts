/**
 * Academic search via OpenAlex and Crossref. Both are free.
 * Query with place + topic + period. Never with a family member's name.
 * Adapted from family-migration-story `papers.py`.
 */
import { fetchJson, type HttpOptions } from "./http.ts";

export type PaperHit = {
  title: string;
  year: number | null;
  venue: string | null;
  type: string | null;
  authors: string;
  doi: string | null;
  oaUrl: string | null;
  via: "openalex" | "crossref";
};

type OpenAlexWork = {
  title?: string;
  publication_year?: number;
  type?: string;
  doi?: string;
  language?: string;
  cited_by_count?: number;
  open_access?: { oa_url?: string };
  primary_location?: { source?: { display_name?: string } };
  authorships?: { author?: { display_name?: string } }[];
};

export function parseOpenAlex(payload: unknown): PaperHit[] {
  const results = (payload as { results?: OpenAlexWork[] }).results ?? [];
  return results
    .filter((work) => work.title)
    .map((work) => ({
      title: work.title!,
      year: work.publication_year ?? null,
      venue: work.primary_location?.source?.display_name ?? null,
      type: work.type ?? null,
      authors: (work.authorships ?? [])
        .slice(0, 3)
        .map((entry) => entry.author?.display_name)
        .filter(Boolean)
        .join(", "),
      doi: work.doi ?? null,
      oaUrl: work.open_access?.oa_url ?? null,
      via: "openalex" as const,
    }));
}

type CrossrefWork = {
  title?: string[];
  type?: string;
  DOI?: string;
  URL?: string;
  language?: string;
  issued?: { "date-parts"?: number[][] };
  "container-title"?: string[];
  author?: { given?: string; family?: string }[];
};

export function parseCrossref(payload: unknown): PaperHit[] {
  const items = (payload as { message?: { items?: CrossrefWork[] } }).message?.items ?? [];
  return items
    .filter((work) => work.title?.[0])
    .map((work) => ({
      title: work.title![0]!,
      year: work.issued?.["date-parts"]?.[0]?.[0] ?? null,
      venue: work["container-title"]?.[0] ?? null,
      type: work.type ?? null,
      authors: (work.author ?? [])
        .slice(0, 3)
        .map((author) => [author.given, author.family].filter(Boolean).join(" "))
        .join(", "),
      doi: work.DOI ? `https://doi.org/${work.DOI}` : null,
      oaUrl: null,
      via: "crossref" as const,
    }));
}

/** OpenAlex and Crossref reject percent-encoded commas and colons inside select/filter. */
export function formQuery(params: Record<string, string>): string {
  return Object.entries(params)
    .map(([key, value]) => {
      const encoded = encodeURIComponent(value).replace(/%2C/g, ",").replace(/%3A/g, ":");
      return `${encodeURIComponent(key)}=${encoded}`;
    })
    .join("&");
}

export async function searchPapers(
  query: string,
  options: HttpOptions & {
    limit?: number;
    since?: number;
    openAccessOnly?: boolean;
    openAlexKey?: string;
  } = {},
): Promise<PaperHit[]> {
  const limit = options.limit ?? 8;
  const filter = [
    options.since ? `from_publication_date:${options.since}-01-01` : "",
    options.openAccessOnly ? "is_oa:true" : "",
  ].filter(Boolean);
  const openAlex: Record<string, string> = {
    search: query,
    per_page: String(limit),
    select:
      "id,doi,title,publication_year,primary_location,open_access,cited_by_count,authorships,language,type",
  };
  if (filter.length) openAlex.filter = filter.join(",");
  const key = options.openAlexKey ?? process.env.OPENALEX_API_KEY;
  if (key) openAlex.api_key = key;
  const openAlexHits = parseOpenAlex(
    await fetchJson(`https://api.openalex.org/works?${formQuery(openAlex)}`, options),
  );
  if (options.openAccessOnly) return dedupe(openAlexHits);
  const crossref: Record<string, string> = {
    "query.bibliographic": query,
    rows: String(Math.max(3, Math.floor(limit / 2))),
    select: "DOI,title,issued,container-title,author,type,URL",
  };
  if (options.since) crossref.filter = `from-pub-date:${options.since}`;
  const crossrefHits = parseCrossref(
    await fetchJson(`https://api.crossref.org/works?${formQuery(crossref)}`, options),
  );
  return dedupe([...openAlexHits, ...crossrefHits]);
}

function dedupe(hits: PaperHit[]): PaperHit[] {
  const seen = new Set<string>();
  const out: PaperHit[] = [];
  for (const hit of hits) {
    const key = (hit.doi || hit.title).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(hit);
  }
  return out;
}
