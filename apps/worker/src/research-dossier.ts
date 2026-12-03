/**
 * Place-and-year research step for build_story.
 * Adapted from family-migration-story scripts/research (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * Calls the clients in @fj/research. Does not reimplement them.
 * A person's name is never added to a query. consentNameSearch only relaxes the
 * guard; this step still searches by place and year.
 */
import {
  assertPlaceYearQuery,
  collectPersonNames,
  indexPeople,
  isFreeCommonsLicense,
  lookupPlace,
  queriesForTarget,
  researchTargets,
  searchCommons,
  searchEuropeana,
  searchInternetArchive,
  searchPapers,
  worldEventsForTargets,
  type ArchiveHit,
  type DossierClaim,
  type DossierPlace,
  type FamilyTree,
  type FetchLike,
  type ImageCredit,
  type PaperHit,
  type ResearchDossier,
  type ResearchTarget,
} from "@fj/research";

const DEMO_KEY = "api2demo";

export type GatherDossierInput = {
  tree: FamilyTree;
  consentNameSearch?: boolean;
  fetch?: FetchLike;
  env?: NodeJS.ProcessEnv;
};

export async function gatherDossier(input: GatherDossierInput): Promise<ResearchDossier> {
  const env = input.env ?? {};
  const names = collectPersonNames(input.tree);
  const consent = input.consentNameSearch === true;
  const targets = researchTargets(input.tree);
  const http = { fetch: input.fetch };
  const europeanaKey = env.EUROPEANA_API_KEY?.trim() ?? "";
  const warnings: string[] = [];
  if (europeanaKey === DEMO_KEY) {
    warnings.push(
      "Refusing the Europeana public demo key. Set EUROPEANA_API_KEY to an application key.",
    );
  }
  const queries: string[] = [];
  const seenQueries = new Set<string>();
  const claims: DossierClaim[] = [];
  const images: ImageCredit[] = [];
  const seenImages = new Set<string>();
  const places: DossierPlace[] = [];
  const openQuestions: string[] = [];

  const remember = (query: string) => {
    assertPlaceYearQuery(query, names, consent);
    if (seenQueries.has(query)) return;
    seenQueries.add(query);
    queries.push(query);
  };

  for (const target of targets) {
    const topical = queriesForTarget(target);
    const commonsQuery = [target.place, target.firstYear ? String(target.firstYear) : ""]
      .filter(Boolean)
      .join(" ");
    for (const query of [...topical, commonsQuery]) remember(query);

    let hit: Awaited<ReturnType<typeof lookupPlace>>[number] | undefined;
    try {
      const found = await lookupPlace(target.place, { ...http, lang: "he", limit: 3 });
      hit = found[0];
    } catch (error) {
      warnings.push(`lookupPlace ${target.place}: ${message(error)}`);
    }
    places.push({
      place: target.place,
      qid: hit?.qid ?? null,
      label: hit?.label ?? null,
      coords: hit?.coords ?? null,
      names: hit?.names ?? {},
      window: target.window,
      roles: target.roles,
      personIds: target.personIds,
    });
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
    try {
      const credits = await searchCommons(commonsQuery, {
        ...http,
        limit: 6,
        place: target.place,
      });
      let kept = 0;
      for (const credit of credits) {
        if (kept >= 3) break;
        if (!credit.author?.trim() || !credit.license?.trim() || !credit.page?.trim()) continue;
        if (!isFreeCommonsLicense(credit.license)) continue;
        if (seenImages.has(credit.page)) continue;
        seenImages.add(credit.page);
        images.push({ ...credit, place: target.place });
        kept += 1;
      }
    } catch (error) {
      warnings.push(`searchCommons ${target.place}: ${message(error)}`);
    }

    const sourced = claims.filter(
      (claim) => claim.place === target.place && claim.sources.length > 0 && claim.topic !== "gap",
    );
    if (sourced.length < 3) {
      openQuestions.push(
        `${target.place}: fewer than three cited claims for ${whenOf(target) || "these years"}. Still open: who lived there, what people did, and which census or yearbook holds the numbers. Name indexes stay closed without consent.`,
      );
    }
    if (target.roles.some((role) => /emig|immi|arrival/i.test(role))) {
      openQuestions.push(mirrorQuestion(target));
    }
    if (sourced.length === 0) claims.push(gapClaim(target));
  }

  const people = indexPeople(input.tree);
  for (const oral of input.tree.oral_history ?? []) {
    const about = oral.about?.[0];
    const person = about ? people.get(about) : undefined;
    const place = person?.birth?.place || person?.residences?.[0]?.place || "oral history";
    claims.push({
      id: `c-oral-${claims.length + 1}`,
      place,
      when: null,
      topic: "oral",
      text: { he: oral.text, en: oral.text },
      confidence: "tradition",
      sources: ["oral history, kept on this machine"],
      people: oral.about,
    });
  }

  return {
    places,
    claims,
    world: worldEventsForTargets(targets),
    images,
    openQuestions,
    queries,
    warnings,
  };
}

/** Documented and probable claims can enter the film. Tradition and speculation stay on the dossier. */
export function claimsForStory(claims: DossierClaim[]): DossierClaim[] {
  return claims.filter(
    (claim) => claim.confidence === "documented" || claim.confidence === "probable",
  );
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
