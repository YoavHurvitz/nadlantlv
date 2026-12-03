/**
 * One place-and-year research pass.
 * Adapted from family-migration-story scripts/research (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * A person's name is never added to a query. consentNameSearch only relaxes the
 * guard; this pass still searches by place and year.
 */
import { searchEuropeana, searchInternetArchive, type ArchiveHit } from "./archives.ts";
import { isFreeCommonsLicense, searchCommons } from "./commons.ts";
import type { DossierClaim, DossierPlace, ImageCredit, ResearchDossier } from "./dossier.ts";
import {
  indexPeople,
  queriesForTarget,
  researchTargets,
  type FamilyTree,
  type ResearchTarget,
} from "./familytree.ts";
import type { FetchLike } from "./http.ts";
import { searchPapers, type PaperHit } from "./papers.ts";
import { lookupPlace } from "./places.ts";
import { assertPlaceYearQuery } from "./privacy.ts";
import { worldEventsForTargets } from "./world-spine.ts";

const DEMO_KEY = "api2demo";

export type TargetPassEnv = {
  EUROPEANA_API_KEY?: string;
  OPENALEX_API_KEY?: string;
};

export type TargetPass = {
  place: string;
  placeRow: DossierPlace;
  claims: DossierClaim[];
  images: ImageCredit[];
  queries: string[];
  openQuestions: string[];
  warnings: string[];
};

export async function researchTarget(input: {
  target: ResearchTarget;
  names: string[];
  consentNameSearch: boolean;
  fetch?: FetchLike;
  env?: TargetPassEnv;
}): Promise<TargetPass> {
  const env = input.env ?? {};
  const consent = input.consentNameSearch === true;
  const http = { fetch: input.fetch };
  const europeanaKey = env.EUROPEANA_API_KEY?.trim() ?? "";
  const warnings: string[] = [];
  if (europeanaKey === DEMO_KEY) {
    warnings.push(
      "Refusing the Europeana public demo key. Set EUROPEANA_API_KEY to an application key.",
    );
  }
  const target = input.target;
  const topical = queriesForTarget(target);
  const commonsQuery = [target.place, target.firstYear ? String(target.firstYear) : ""]
    .filter(Boolean)
    .join(" ");
  const queries = [...topical, commonsQuery];
  for (const query of queries) assertPlaceYearQuery(query, input.names, consent);

  const claims: DossierClaim[] = [];
  let hit: Awaited<ReturnType<typeof lookupPlace>>[number] | undefined;
  try {
    const found = await lookupPlace(target.place, { ...http, lang: "he", limit: 3 });
    hit = found[0];
  } catch (error) {
    warnings.push(`lookupPlace ${target.place}: ${message(error)}`);
  }
  const placeRow: DossierPlace = {
    place: target.place,
    qid: hit?.qid ?? null,
    label: hit?.label ?? null,
    coords: hit?.coords ?? null,
    names: hit?.names ?? {},
    window: target.window,
    roles: target.roles,
    personIds: target.personIds,
  };
  if (hit) claims.push(placeClaim(target, hit.label, hit.description, hit.qid));

  let papersKept = 0;
  let archivesKept = 0;
  let europeanaKept = 0;
  for (const query of topical) {
    if (papersKept < 2) {
      try {
        const papers = await searchPapers(query, {
          ...http,
          limit: 4,
          openAlexKey: env.OPENALEX_API_KEY ?? "",
        });
        for (const paper of papers) {
          if (papersKept >= 2) break;
          pushClaim(claims, paperClaim(target, paper));
          papersKept += 1;
        }
      } catch (error) {
        warnings.push(`searchPapers ${target.place}: ${message(error)}`);
      }
    }
    if (archivesKept < 2) {
      try {
        const books = await searchInternetArchive(query, { ...http, limit: 4 });
        for (const book of books) {
          if (archivesKept >= 2) break;
          pushClaim(claims, archiveClaim(target, book));
          archivesKept += 1;
        }
      } catch (error) {
        warnings.push(`searchInternetArchive ${target.place}: ${message(error)}`);
      }
    }
    if (europeanaKept < 2 && europeanaKey && europeanaKey !== DEMO_KEY) {
      try {
        const items = await searchEuropeana(query, {
          ...http,
          limit: 4,
          apiKey: europeanaKey,
        });
        for (const item of items) {
          if (europeanaKept >= 2) break;
          const claim = europeanaClaim(target, item);
          if (!claim) continue;
          pushClaim(claims, claim);
          europeanaKept += 1;
        }
      } catch (error) {
        warnings.push(`searchEuropeana ${target.place}: ${message(error)}`);
      }
    }
  }

  const images: ImageCredit[] = [];
  try {
    const credits = await searchCommons(commonsQuery, {
      ...http,
      limit: 6,
      place: target.place,
    });
    for (const credit of credits) {
      if (images.length >= 3) break;
      if (!credit.author?.trim() || !credit.license?.trim() || !credit.page?.trim()) continue;
      if (!isFreeCommonsLicense(credit.license)) continue;
      if (images.some((existing) => existing.page === credit.page)) continue;
      images.push({ ...credit, place: target.place });
    }
  } catch (error) {
    warnings.push(`searchCommons ${target.place}: ${message(error)}`);
  }

  const openQuestions: string[] = [];
  const sourced = claims.filter((claim) => claim.sources.length > 0 && claim.topic !== "gap");
  if (sourced.length < 3) {
    openQuestions.push(
      `${target.place}: fewer than three cited claims for ${whenOf(target) || "these years"}. Still open: who lived there, what people did, and which census or yearbook holds the numbers. Name indexes stay closed without consent.`,
    );
  }
  if (target.roles.some((role) => /emig|immi|arrival/i.test(role))) {
    openQuestions.push(mirrorQuestion(target));
  }
  if (sourced.length === 0) claims.push(gapClaim(target));

  return {
    place: target.place,
    placeRow,
    claims,
    images,
    queries,
    openQuestions,
    warnings,
  };
}

/**
 * Documented and probable claims can enter the film.
 * Tradition and speculation stay on the dossier.
 * A claim marked includeInFilm: false stays out even when it is sourced.
 */
export function claimsForStory(claims: DossierClaim[]): DossierClaim[] {
  return claims.filter((claim) => {
    if (claim.includeInFilm === false) return false;
    return claim.confidence === "documented" || claim.confidence === "probable";
  });
}

export function dossierFromPasses(tree: FamilyTree, passes: TargetPass[]): ResearchDossier {
  const places: DossierPlace[] = [];
  const claims: DossierClaim[] = [];
  const images: ImageCredit[] = [];
  const queries: string[] = [];
  const openQuestions: string[] = [];
  const warnings: string[] = [];
  const seenImages = new Set<string>();
  const seenQueries = new Set<string>();
  for (const pass of passes) {
    if (!pass) continue;
    places.push(pass.placeRow);
    for (const claim of pass.claims) pushClaim(claims, claim);
    for (const image of pass.images) {
      if (seenImages.has(image.page)) continue;
      seenImages.add(image.page);
      images.push(image);
    }
    for (const query of pass.queries) {
      if (seenQueries.has(query)) continue;
      seenQueries.add(query);
      queries.push(query);
    }
    openQuestions.push(...pass.openQuestions);
    for (const warning of pass.warnings) {
      if (!warnings.includes(warning)) warnings.push(warning);
    }
  }
  claims.push(...oralClaims(tree, claims.length));
  return {
    places,
    claims,
    world: worldEventsForTargets(researchTargets(tree)),
    images,
    openQuestions,
    queries,
    warnings,
  };
}

function oralClaims(tree: FamilyTree, start: number): DossierClaim[] {
  const people = indexPeople(tree);
  const claims: DossierClaim[] = [];
  for (const oral of tree.oral_history ?? []) {
    const about = oral.about?.[0];
    const person = about ? people.get(about) : undefined;
    const place = person?.birth?.place || person?.residences?.[0]?.place || "oral history";
    claims.push({
      id: `c-oral-${start + claims.length + 1}`,
      place,
      when: null,
      topic: "oral",
      text: { he: oral.text, en: oral.text },
      confidence: "tradition",
      sources: ["oral history, kept on this machine"],
      people: oral.about,
    });
  }
  return claims;
}

function pushClaim(claims: DossierClaim[], claim: DossierClaim): void {
  const key = `${claim.place}\n${(claim.sources[0] ?? claim.text.en).toLowerCase()}`;
  if (
    claims.some(
      (existing) =>
        `${existing.place}\n${(existing.sources[0] ?? existing.text.en).toLowerCase()}` === key,
    )
  ) {
    return;
  }
  claims.push(claim);
}

function whenOf(target: ResearchTarget): string {
  return target.window ? `${target.window[0]}-${target.window[1]}` : "";
}

function placeClaim(
  target: ResearchTarget,
  label: string | null,
  description: string | null,
  qid: string,
): DossierClaim {
  const named = label && label !== target.place ? label : target.place;
  const gloss = description ? ` (${description})` : "";
  return {
    id: `c-place-${slug(target.place)}`,
    place: target.place,
    when: whenOf(target) || null,
    topic: "place",
    confidence: "probable",
    people: target.personIds,
    sources: [`https://www.wikidata.org/wiki/${qid}`],
    text: {
      he: `לפי ויקינתונים, ${target.place} הוא ${named}${gloss}. זה כיוון למקום, לא מפקד.`,
      en: `Wikidata identifies ${target.place} as ${named}${gloss}. This orients the place; it is not a census.`,
    },
  };
}

function paperClaim(target: ResearchTarget, paper: PaperHit): DossierClaim {
  const year = paper.year ? ` (${paper.year})` : "";
  const documented = Boolean(paper.doi);
  const source = paper.doi || paper.oaUrl || paper.title;
  return {
    id: `c-paper-${slug(target.place)}-${slug(paper.title).slice(0, 24)}`,
    place: target.place,
    when: whenOf(target) || null,
    topic: "scholarship",
    confidence: documented ? "documented" : "probable",
    people: target.personIds,
    sources: [source],
    text: {
      he: `מחקר על ${target.place} בשנים ${whenOf(target) || "שנרשמו"}: «${clip(paper.title)}»${year}.`,
      en: `Scholarship on ${target.place} in ${whenOf(target) || "the recorded years"}: “${clip(paper.title)}”${year}.`,
    },
  };
}

function archiveClaim(target: ResearchTarget, hit: ArchiveHit): DossierClaim {
  const census = /census|yearbook|salname|annuaire|перепись|מפקד/i.test(hit.title);
  return {
    id: `c-ia-${slug(target.place)}-${slug(hit.title).slice(0, 24)}`,
    place: target.place,
    when: hit.year || whenOf(target) || null,
    topic: "archive",
    confidence: census ? "documented" : "probable",
    people: target.personIds,
    sources: [hit.url],
    text: census
      ? {
          he: `שנתון או מפקד בארכיון האינטרנט על ${target.place}: «${clip(hit.title)}».`,
          en: `A digitised census or yearbook for ${target.place}: “${clip(hit.title)}”.`,
        }
      : {
          he: `פריט בארכיון האינטרנט על ${target.place}: «${clip(hit.title)}».`,
          en: `An Internet Archive item on ${target.place}: “${clip(hit.title)}”.`,
        },
  };
}

function europeanaClaim(target: ResearchTarget, hit: ArchiveHit): DossierClaim | null {
  if (!hit.title?.trim() || !hit.url) return null;
  return {
    id: `c-eu-${slug(target.place)}-${slug(hit.title).slice(0, 24)}`,
    place: target.place,
    when: hit.year || whenOf(target) || null,
    topic: "heritage",
    confidence: "probable",
    people: target.personIds,
    sources: [hit.url],
    text: {
      he: `פריט מורשת באירופיאנה על ${target.place}: «${clip(hit.title)}».`,
      en: `A Europeana item on ${target.place}: “${clip(hit.title)}”.`,
    },
  };
}

function gapClaim(target: ResearchTarget): DossierClaim {
  const when = whenOf(target);
  return {
    id: `c-gap-${slug(target.place)}`,
    place: target.place,
    when: when || null,
    topic: "gap",
    confidence: "speculative",
    people: target.personIds,
    sources: [],
    text: {
      he: `ייתכן ש־${target.place}${when ? ` בשנים ${when}` : ""} הוא המקום ברשומה, אך לא נמצא מקור. הרשומה המשפחתית לבדה אינה מתעדת את תולדות המקום.`,
      en: `Perhaps ${target.place}${when ? ` in ${when}` : ""} is the place in the record, but no source was found. The family record alone does not document the town's history.`,
    },
  };
}

function mirrorQuestion(target: ResearchTarget): string {
  return `${target.place}: the other side of the mirror — who remained after people left, and who was already in the place they reached. Place-and-year search does not answer that.`;
}

function clip(value: string): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > 140 ? `${clean.slice(0, 139)}…` : clean;
}

function slug(value: string): string {
  const folded = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return folded || "x";
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : "request failed";
}
