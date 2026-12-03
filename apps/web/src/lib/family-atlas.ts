import type { JourneyStopInsert, ReportPrefs } from "@fj/db";
import { buildStoryPackage, type Storyboard } from "@fj/film/api";
import { createProjector, routePoly, type LonLat } from "@fj/film/geometry";
import {
  defaultIncludeInFilm,
  dossierFromPasses,
  gazetteerLookup,
  researchTargets,
  samePlace,
  sourceLabel,
  worldEventsForTargets,
  yearOf,
  type DossierClaim,
  type FamilyTree,
  type ImageCredit,
  type ResearchDossier,
  type TargetPass,
  type WorldEvent,
} from "@fj/research";

import { routeThrough } from "./atlas-route.ts";
import { skylineFor } from "./atlas-demo.ts";
import {
  stopSectionId,
  type FamilyChapterView,
  type FamilyClaimView,
  type FamilyImageView,
  type FamilySource,
  type FamilyStop,
  type FamilyUnplaced,
  type FamilyView,
  type FamilyWorldView,
  type StoryText,
} from "./family-types.ts";

export type AssembleInput = {
  familyId: string;
  tree: FamilyTree;
  stops: JourneyStopInsert[];
  status: FamilyView["status"];
  passes: TargetPass[];
  dossier: ResearchDossier | null;
  storyboard: Storyboard | null;
  consultedAt: string;
  prefs: ReportPrefs;
  progress: FamilyView["progress"];
  storyLang: "he" | "en";
};

const QUESTION_OF: Record<string, string | null> = {
  place: "name_and_state",
  name_and_state: "name_and_state",
  archive: "register_implications",
  register_implications: "register_implications",
  what_people_did: "what_people_did",
  heritage: "what_is_still_there",
  what_is_still_there: "what_is_still_there",
  migrations: "migrations",
  laws_and_institutions: "laws_and_institutions",
  who_lived_there: "who_lived_there",
  disasters_and_disease: "disasters_and_disease",
  wars_and_violence: "wars_and_violence",
  other_side_of_mirror: "other_side_of_mirror",
  scholarship: null,
  oral: null,
  gap: null,
};

const WAR = /\b(war|wars|massacre|deportation|pogrom|occupation|genocide)\b|מלחמה|גירוש|פרעות|טבח/i;
const DISASTER = /\b(famine|cholera|typhus|earthquake|epidemic)\b|רעב|כולרה|טיפוס|רעידת/i;

export function assembleFamilyView(input: AssembleInput): FamilyView {
  const dossier =
    input.dossier ??
    (input.passes.length ? dossierFromPasses(input.tree, input.passes) : emptyDossier(input.tree));
  const storyboard =
    input.storyboard ??
    buildStoryPackage({
      tree: input.tree,
      claims: dossier.claims,
      world: dossier.world,
      periodImages: dossier.images,
    }).storyboard;
  const bend = storyboard.scenes.find((scene) => scene.map?.route)?.map?.route?.bend ?? 0.18;
  const person = personName(input.tree);
  const placed = orderStops(input.stops);
  const used = new Set<string>();
  const stops: FamilyStop[] = placed.map((stop, index) => {
    const known = gazetteerLookup(stop.place_name);
    const found = dossier.places.find((place) => samePlace(place.place, stop.place_name));
    const today = todayName(stop.place_name, known?.name ?? null, found?.label ?? null);
    const last = index === placed.length - 1;
    return {
      id: `stop-${index}`,
      sectionId: uniqueSection(stop.place_name, used),
      name: { he: stop.place_name, en: stop.place_name, ru: stop.place_name },
      familyLabel: stop.place_name,
      today,
      lng: stop.lng,
      lat: stop.lat,
      year: stop.year,
      kind: index === 0 ? "origin" : last && placed.length > 1 ? "destination" : "waypoint",
      skyline: skylineFor(known?.name ?? found?.label ?? stop.place_name),
      location: "probable",
    };
  });
  const unplaced: FamilyUnplaced[] = [];
  for (const place of placesInTree(input.tree)) {
    if (stops.some((stop) => samePlace(stop.familyLabel, place))) continue;
    if (unplaced.some((item) => samePlace(item.place, place))) continue;
    unplaced.push({
      place,
      year: yearForPlace(input.tree, place),
      sectionId: uniqueSection(place, used),
      skyline: "skyline-generic.svg",
    });
  }
  const sectionFor = (place: string) =>
    stops.find((stop) => samePlace(stop.familyLabel, place))?.sectionId ??
    unplaced.find((item) => samePlace(item.place, place))?.sectionId ??
    uniqueSection(place, used);

  const claims: FamilyClaimView[] = [];
  const openQuestions: FamilyView["openQuestions"] = [];
  dossier.claims.forEach((claim, index) => {
    if (claim.topic === "gap" || claim.sources.length === 0) {
      openQuestions.push({
        id: `open-gap-${index}`,
        text: {
          he: `עדיין אין מקור ל${claim.place}.`,
          en: `Still no source for ${claim.place}.`,
        },
      });
      return;
    }
    claims.push(toClaim(claim, index, sectionFor(claim.place), input.prefs));
  });
  for (const [index, question] of dossier.openQuestions.entries()) {
    openQuestions.push({ id: `open-${index}`, text: presentOpen(question) });
  }

  const images: FamilyImageView[] = dossier.images
    .filter((image) => image.author?.trim() && image.license?.trim() && image.page?.trim())
    .map((image) => toImage(image, sectionFor(image.place ?? "")));

  const world = (
    dossier.world.length ? dossier.world : worldEventsForTargets(researchTargets(input.tree))
  ).map((event, index) => toWorld(event, index, input.prefs));

  const chapters = storyboard.scenes
    .filter((scene) => scene.kind === "story")
    .map((scene) => toChapter(scene, sectionFor, input.prefs));

  const sources = collectSources(claims, images, world);
  const route = routeThrough(stops, bend);
  return {
    familyId: input.familyId,
    status: input.status,
    progress: input.progress,
    storyLang: input.storyLang,
    consultedAt: input.consultedAt,
    person,
    bend,
    route,
    routePath: reportPath(stops, bend),
    stops,
    unplaced,
    chapters,
    claims,
    images,
    world,
    openQuestions,
    sources,
  };
}

function emptyDossier(tree: FamilyTree): ResearchDossier {
  return {
    places: [],
    claims: [],
    world: worldEventsForTargets(researchTargets(tree)),
    images: [],
    openQuestions: [],
    queries: [],
    warnings: [],
  };
}

function personName(tree: FamilyTree): FamilyView["person"] {
  const person = tree.people.find((item) => item.id === tree.subject) ?? tree.people[0];
  const name = [person?.given, person?.surname].filter(Boolean).join(" ").trim();
  const safe = name || "";
  return { he: safe, en: safe, ru: safe };
}

function orderStops(stops: JourneyStopInsert[]): JourneyStopInsert[] {
  return [...stops].sort((a, b) => a.sort_order - b.sort_order);
}

function placesInTree(tree: FamilyTree): string[] {
  const names: string[] = [];
  const add = (place: string | null | undefined) => {
    if (!place?.trim()) return;
    if (!names.some((item) => samePlace(item, place))) names.push(place.trim());
  };
  for (const person of tree.people) {
    add(person.birth?.place);
    add(person.death?.place);
    for (const residence of person.residences ?? []) add(residence.place);
  }
  return names;
}

function yearForPlace(tree: FamilyTree, place: string): number | null {
  for (const person of tree.people) {
    if (samePlace(person.birth?.place, place)) return yearOf(person.birth?.date);
    for (const residence of person.residences ?? []) {
      if (samePlace(residence.place, place)) return yearOf(residence.date);
    }
  }
  return null;
}

function todayName(
  family: string,
  canonical: string | null,
  official: string | null,
): string | null {
  const candidate = official && official !== family ? official : canonical;
  if (!candidate || candidate === family) return null;
  return candidate;
}

function uniqueSection(place: string, used: Set<string>): string {
  const base = stopSectionId(place);
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  const id = `${base}-${n}`;
  used.add(id);
  return id;
}

function toClaim(
  claim: DossierClaim,
  index: number,
  sectionId: string,
  prefs: ReportPrefs,
): FamilyClaimView {
  const topic = claim.topic ? (QUESTION_OF[claim.topic] ?? null) : null;
  const id = claim.id ?? `claim-${index}`;
  const sensitive = !defaultIncludeInFilm(topic) || !defaultIncludeInFilm(claim.topic);
  return {
    id,
    place: claim.place,
    sectionId,
    topic,
    confidence: claim.confidence,
    text: claim.text,
    sources: claim.sources.map(asSource),
    sensitive,
    oral: claim.topic === "oral",
    includeInFilm: prefs.include[id] ?? !sensitive,
    correction: prefs.corrections[id] ?? null,
  };
}

function toImage(image: ImageCredit, sectionId: string): FamilyImageView {
  return {
    key: image.key,
    title: image.title.replace(/^File:/, ""),
    author: image.author,
    license: image.license,
    page: image.page,
    file: image.file ?? null,
    width: image.width ?? null,
    height: image.height ?? null,
    place: image.place ?? null,
    sectionId,
  };
}

function toWorld(event: WorldEvent, index: number, prefs: ReportPrefs): FamilyWorldView {
  const id = `world-${index}`;
  const blob = `${event.text.he} ${event.text.en}`;
  const sensitive = WAR.test(blob) || DISASTER.test(blob);
  return {
    id,
    date: event.date,
    text: event.text,
    sources: event.sources.map(asSource),
    sensitive,
    includeInFilm: prefs.include[id] ?? !sensitive,
  };
}

function toChapter(
  scene: Storyboard["scenes"][number],
  sectionFor: (place: string) => string,
  prefs: ReportPrefs,
): FamilyChapterView {
  const id = `chapter-${scene.id}`;
  return {
    id,
    sectionId: scene.place ? sectionFor(scene.place) : id,
    place: scene.place ?? null,
    year: scene.year,
    yearsLabel: scene.yearsLabel,
    title: scene.title,
    lines: scene.say,
    card: scene.card
      ? {
          kick: scene.card.kick,
          title: scene.card.title,
          sub: scene.card.sub.he || scene.card.sub.en,
        }
      : null,
    confidence: scene.confidence,
    includeInFilm: prefs.include[id] ?? defaultIncludeInFilm(null),
  };
}

function presentOpen(raw: string): StoryText {
  if (raw.includes("other side of the mirror")) {
    const place = raw.split(":")[0]?.trim() ?? "";
    return {
      he: `${place}: הצד השני של הראי עוד פתוח. חיפוש לפי מקום ושנה לא אומר מי הגיע אחרי המשפחה, או מי יצא מן המקום שאליו באו.`,
      en: raw,
    };
  }
  if (raw.includes("fewer than three cited claims")) {
    const place = raw.split(":")[0]?.trim() ?? "";
    return {
      he: `${place}: עדיין פתוח מי גר שם, במה עסקו, ואיזה מפקד או שנתון מחזיק את המספרים. בלי חיפוש לפי שם.`,
      en: raw,
    };
  }
  return { he: raw, en: raw };
}

function asSource(source: string): FamilySource {
  const trimmed = source.trim();
  let href: string | null = null;
  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") href = url.toString();
  } catch {
    href = null;
  }
  return { href, label: sourceLabel(trimmed) || trimmed, page: pageOf(trimmed) };
}

function pageOf(source: string): string | null {
  const match = source.match(/\b(?:p|pp|pages?)\.?\s*(\d+(?:\s*[-–]\s*\d+)?)/i);
  return match?.[1] ?? null;
}

function collectSources(
  claims: FamilyClaimView[],
  images: FamilyImageView[],
  world: FamilyWorldView[],
): FamilyView["sources"] {
  const seen = new Set<string>();
  const sources: FamilyView["sources"] = [];
  const add = (href: string | null, label: string) => {
    const key = href ?? label;
    if (!key || seen.has(key)) return;
    seen.add(key);
    sources.push({ href, label });
  };
  for (const claim of claims) {
    for (const source of claim.sources) add(source.href, source.label);
  }
  for (const image of images) add(image.page, sourceLabel(image.page));
  for (const event of world) {
    for (const source of event.sources) add(source.href, source.label);
  }
  return sources;
}

function reportPath(stops: { lng: number; lat: number }[], bend: number): FamilyView["routePath"] {
  if (stops.length < 2) return null;
  const points: LonLat[] = stops.map((stop) => [stop.lng, stop.lat]);
  const lons = points.map((point) => point[0]);
  const lats = points.map((point) => point[1]);
  const project = createProjector(
    {
      w: Math.min(...lons) - 1,
      e: Math.max(...lons) + 1,
      s: Math.min(...lats) - 1,
      n: Math.max(...lats) + 1,
    },
    8,
  );
  const poly = routePoly(points, project, bend);
  if (!poly.pts.length) return null;
  const xs = poly.pts.map((point) => point[0]);
  const ys = poly.pts.map((point) => point[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX || 1;
  const height = Math.max(...ys) - minY || 1;
  const d = poly.pts
    .map((point, index) => {
      const x = (((point[0] - minX) / width) * 100).toFixed(2);
      const y = (((point[1] - minY) / height) * 100).toFixed(2);
      return `${index === 0 ? "M" : "L"}${x},${y}`;
    })
    .join("");
  return { d, viewBox: "0 0 100 100" };
}
