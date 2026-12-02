/**
 * Wikimedia Commons search. Period images for the film must keep author, license, and page.
 * Adapted from family-migration-story `commons_search.py` / `commons_fetch.py`.
 * Query with place + year. Natural Earth, not Commons, supplies the basemap.
 */
import { fetchJson, type HttpOptions } from "./http.ts";
import type { ImageCredit } from "./dossier.ts";

function stripHtml(value: string | undefined): string {
  const text = (value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  const half = Math.floor(text.length / 2);
  if (text.length % 2 === 1 && text.slice(0, half) === text.slice(half + 1))
    return text.slice(0, half).trim();
  return text;
}

type CommonsPage = {
  title?: string;
  index?: number;
  imageinfo?: {
    url?: string;
    descriptionurl?: string;
    width?: number;
    height?: number;
    thumbwidth?: number;
    thumbheight?: number;
    extmetadata?: Record<string, { value?: string }>;
  }[];
};

export function parseCommonsPages(payload: unknown): ImageCredit[] {
  const pages = Object.values(
    (payload as { query?: { pages?: Record<string, CommonsPage> } }).query?.pages ?? {},
  ).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const credits: ImageCredit[] = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info || !page.title) continue;
    const meta = info.extmetadata ?? {};
    const key = page.title
      .replace(/^File:/, "")
      .replace(/\s+/g, "_")
      .slice(0, 80);
    credits.push({
      key,
      title: page.title,
      author: stripHtml(meta.Artist?.value).slice(0, 120),
      license: stripHtml(meta.LicenseShortName?.value),
      page:
        info.descriptionurl ??
        `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
      file: info.url,
      width: info.thumbwidth || info.width,
      height: info.thumbheight || info.height,
    });
  }
  return credits;
}

export function commonsSearchUrl(query: string, limit: number): string {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: query.includes("filetype:") ? query : `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: String(limit),
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: "1600",
  });
  return `https://commons.wikimedia.org/w/api.php?${params}`;
}

export async function searchCommons(
  query: string,
  options: HttpOptions & { limit?: number; place?: string } = {},
): Promise<ImageCredit[]> {
  const payload = await fetchJson(commonsSearchUrl(query, options.limit ?? 6), options);
  return parseCommonsPages(payload).map((credit) => ({ ...credit, place: options.place }));
}
