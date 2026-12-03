/**
 * One timeline for every branch, in year order.
 * Adapted from family-migration-story references/story-guide.md (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * Scenes are chapters of a life, not one template line per tree event. A scene can hold
 * several life events, one documented or probable claim, and one world event.
 * Tradition and speculation are not narrated. Routes stay representative.
 */
import { orderFamilyMedia, type FamilyMedia } from "@fj/pipeline/media";
import {
  ancestryOrigins,
  displayName,
  indexPeople,
  yearOf,
  type Confidence,
  type DossierClaim,
  type FamilyPerson,
  type FamilyTree,
  type ImageCredit,
  type WorldEvent,
} from "@fj/research";
import { lookupPlace, samePlace } from "./gazetteer.ts";
import { cameraFor, type LonLat } from "./map-geometry.ts";
import { emitStoryFiles, type StoryFiles } from "./story-files.ts";

export type TextPair = { he: string; en: string };

export type ChapterId = "roots" | "departure" | "arrival";

export type StoryCard = { kick: TextPair; title: TextPair; sub: TextPair };

export type StoryOutlineScene = {
  id: string;
  year: number | null;
  yearsLabel: string;
  place?: string;
  personExternalId?: string;
  personIds: string[];
  title: TextPair;
  line: TextPair;
  lines: TextPair[];
  facts: TextPair[];
  card?: StoryCard;
  chapter: ChapterId;
  confidence: Confidence;
};

export type StoryOutline = {
  title: TextPair;
  scenes: StoryOutlineScene[];
};

export type MapRoute = {
  id: string;
  pts: LonLat[];
  /** Always true until a source names the actual road or ship. */
  dotted: true;
  boat: boolean;
  bend: number;
};

export type StoryboardScene = {
  id: string;
  kind: "story" | "credits";
  year: number | null;
  yearsLabel: string;
  title: TextPair;
  say: TextPair[];
  facts: TextPair[];
  card?: StoryCard;
  chapter?: ChapterId;
  confidence: Confidence;
  place?: string;
  personExternalId?: string;
  map?: {
    places: { name: string; c?: LonLat }[];
    route?: MapRoute;
    cam: [number, number, number, number];
  };
  periodImage?: ImageCredit & { caption: TextPair };
  familyMedia: FamilyMedia[];
  origins?: { place: string; share: number }[];
  creditLines?: string[];
  dur?: number;
};

export type Storyboard = {
  title: TextPair;
  langDefault: "he";
  ui: { he: TextPair; en: TextPair };
  sourcesText: TextPair;
  scenes: StoryboardScene[];
};

export type StoryInput = {
  tree: FamilyTree;
  claims?: DossierClaim[];
  /** Dated context. It is not proof that an ancestor was present. */
  world?: WorldEvent[];
  media?: FamilyMedia[];
  periodImages?: ImageCredit[];
};

const DIASPORA_ISRAEL = { w: -12, s: 28, e: 56, n: 58 };

const UI = {
  he: { he: "מסלול מייצג", en: "representative route" },
  en: { he: "מסלול מייצג", en: "representative route" },
};

export function buildStoryPackage(input: StoryInput): {
  outline: StoryOutline;
  storyboard: Storyboard;
  warnings: string[];
  files: StoryFiles;
} {
  const outline = buildOutline(input);
  const storyboard = outlineToStoryboard(outline, input);
  return {
    outline,
    storyboard,
    warnings: checkStoryboard(storyboard),
    files: emitStoryFiles(storyboard),
  };
}

const CHAPTERS: Record<ChapterId, { kick: TextPair; title: TextPair }> = {
  roots: { kick: { he: "פרק א׳", en: "Chapter I" }, title: { he: "שורשים", en: "Roots" } },
  departure: { kick: { he: "פרק ב׳", en: "Chapter II" }, title: { he: "היציאה", en: "Leaving" } },
  arrival: { kick: { he: "פרק ג׳", en: "Chapter III" }, title: { he: "הארץ", en: "The land" } },
};

const ISRAEL = [
  "haifa",
  "חיפה",
  "jaffa",
  "יפו",
  "tel aviv",
  "תל אביב",
  "jerusalem",
  "ירושלים",
  "beer sheva",
  "באר שבע",
  "safed",
  "צפת",
  "tiberias",
  "טבריה",
  "ashdod",
  "אשדוד",
  "israel",
  "ישראל",
];

export function buildOutline(input: StoryInput): StoryOutline {
  const people = indexPeople(input.tree);
  const beats = collectEvents(input.tree, people);
  const groups = groupBeats(beats);
  const usedClaims = new Set<DossierClaim>();
  const usedWorld = new Set<WorldEvent>();
  const narratable = (input.claims ?? []).filter(
    (claim) => claim.confidence === "documented" || claim.confidence === "probable",
  );
  let seenDiaspora = false;
  const scenes: StoryOutlineScene[] = groups.map((group, index) => {
    const place = group.find((beat) => beat.place)?.place;
    const year = group[0]?.year ?? null;
    const endYear = group[group.length - 1]?.year ?? year;
    const chapter = chapterFor(group, seenDiaspora);
    if (place && !isIsraelPlace(place)) seenDiaspora = true;
    const claim = takeClaim(narratable, place, year, usedClaims);
    const world = takeWorld(input.world ?? [], year, usedWorld);
    const lines = group.map((beat) => beat.line);
    if (claim) lines.push(hedge(claim.confidence, "research", claim.text));
    else if (world) lines.push(worldLine(world));
    else lines.push(concreteLine(group));
    if (claim && world) lines.push(worldLine(world));
    const facts = groupFacts(group, world, input.tree, group[0]?.personId);
    const title = sceneTitle(group);
    const spoken = lines.map((line) => clipLine(line));
    return {
      id: `sc-${index + 1}`,
      year,
      yearsLabel: yearSpan(year, endYear),
      place,
      personExternalId: group[0]?.personId,
      personIds: [
        ...new Set(group.map((beat) => beat.personId).filter((id): id is string => Boolean(id))),
      ],
      title,
      line: spoken[0] ?? title,
      lines: spoken,
      facts,
      chapter,
      confidence: "probable" as const,
    };
  });
  stampCards(scenes);
  return { title: filmTitle(input.tree, people), scenes };
}

export function outlineToStoryboard(outline: StoryOutline, input: StoryInput): Storyboard {
  const mediaLeft = orderFamilyMedia([...(input.media ?? [])]);
  const imagesLeft = [...(input.periodImages ?? [])];
  let previous: LonLat | null = null;
  const scenes: StoryboardScene[] = outline.scenes.map((scene, index) => {
    const hit = lookupPlace(scene.place);
    const coords = hit ? [hit.c] : [];
    const route =
      previous && hit
        ? {
            id: `route-${index + 1}`,
            pts: [previous, hit.c] as LonLat[],
            dotted: true as const,
            boat: hit.port && isPort(previous),
            bend: 0.18,
          }
        : undefined;
    if (hit) previous = hit.c;
    const period = takeImage(imagesLeft, scene.place);
    const familyMedia = takeMedia(mediaLeft, scene);
    return {
      id: scene.id,
      kind: "story",
      year: scene.year,
      yearsLabel: scene.yearsLabel,
      title: scene.title,
      say: scene.lines,
      facts: scene.facts,
      card: scene.card,
      chapter: scene.chapter,
      confidence: scene.confidence,
      place: scene.place,
      personExternalId: scene.personExternalId,
      map: {
        places: scene.place ? [{ name: hit?.name ?? scene.place, c: hit?.c }] : [],
        route,
        cam: cameraFor(route ? route.pts : coords, DIASPORA_ISRAEL),
      },
      periodImage: period
        ? { ...period, caption: { he: period.title, en: period.title } }
        : undefined,
      familyMedia,
    };
  });

  const last = scenes[scenes.length - 1];
  if (last && mediaLeft.length)
    last.familyMedia = orderFamilyMedia([...last.familyMedia, ...mediaLeft.splice(0)]);
  if (last) {
    last.origins = ancestryOrigins(input.tree).map((row) => ({
      place: row.place,
      share: Math.round(row.share * 1000) / 10,
    }));
  }

  const creditLines = creditRoll(input, scenes);
  scenes.push({
    id: "credits",
    kind: "credits",
    year: null,
    yearsLabel: "",
    title: { he: "מקורות", en: "Sources" },
    say: [{ he: "המקורות והקרדיטים.", en: "Sources and credits." }],
    facts: [],
    confidence: "documented",
    familyMedia: [],
    creditLines,
    dur: 9,
    map: { places: [], cam: cameraFor([], DIASPORA_ISRAEL) },
  });

  return {
    title: outline.title,
    langDefault: "he",
    ui: UI,
    sourcesText: {
      he: "מפת רקע: Natural Earth (נחלת הכלל). גבולות המפה הם של היום. תצלומי תקופה: ויקישיתוף, עם קרדיט לכל תמונה. תצלומי המשפחה: מה שהמשפחה העלתה. מסלול מקווקו הוא מסלול מייצג, לא הדרך המדויקת.",
      en: "Basemap: Natural Earth (public domain). Borders on the map are modern. Period images: Wikimedia Commons, credited on each card. Family photographs: uploaded by the family. A dotted line is a representative route, not the exact path.",
    },
    scenes,
  };
}

export function checkStoryboard(board: Storyboard): string[] {
  const warnings: string[] = [];
  for (const scene of board.scenes) {
    for (const line of scene.say) {
      if (line.he.length > 200) warnings.push(`${scene.id} Hebrew line is over 200 characters`);
      if (line.en.length > 200) warnings.push(`${scene.id} English line is over 200 characters`);
      if (scene.kind === "story" && scene.say.length < 2) {
        warnings.push(`${scene.id} is only one template line`);
      }
      if (scene.confidence === "tradition") {
        if (!line.he.includes("לפי המסופר במשפחה"))
          warnings.push(`${scene.id} tradition is not hedged in Hebrew`);
        if (!/family says/i.test(line.en))
          warnings.push(`${scene.id} tradition is not hedged in English`);
      }
      if (scene.confidence === "speculative") {
        if (!line.he.includes("ייתכן"))
          warnings.push(`${scene.id} speculation is not hedged in Hebrew`);
        if (!/perhaps/i.test(line.en))
          warnings.push(`${scene.id} speculation is not hedged in English`);
      }
    }
    if (
      scene.periodImage &&
      (!scene.periodImage.author || !scene.periodImage.license || !scene.periodImage.page)
    ) {
      warnings.push(`${scene.id} period image is missing a credit`);
    }
    for (const media of scene.familyMedia) {
      if (!media.src || !media.credit)
        warnings.push(`${scene.id} family media ${media.id} is missing src or credit`);
    }
    if (scene.map?.route && scene.map.route.dotted !== true)
      warnings.push(`${scene.id} route must stay representative`);
  }
  if (
    !board.sourcesText.en.includes("Natural Earth") ||
    !board.sourcesText.he.includes("ויקישיתוף")
  ) {
    warnings.push("credits text is missing the basemap or Commons attribution");
  }
  return warnings;
}

type EventKind = "record" | "oral" | "research";
type BeatKind = "birth" | "death" | "leave" | "arrive" | "live" | "marriage";

type StoryEvent = {
  year: number | null;
  place?: string;
  personId?: string;
  kind: EventKind;
  beat: BeatKind;
  confidence: Confidence;
  title: TextPair;
  line: TextPair;
  sort: number;
};

function collectEvents(tree: FamilyTree, people: Map<string, FamilyPerson>): StoryEvent[] {
  const events: StoryEvent[] = [];
  for (const person of tree.people) {
    if (person.birth?.date || person.birth?.place) {
      events.push({
        year: yearOf(person.birth?.date),
        place: person.birth?.place ?? undefined,
        personId: person.id,
        kind: "record",
        beat: "birth",
        confidence: "probable",
        sort: 0,
        title: { he: "תחילת הענף", en: "Where the line starts" },
        line: birthLine(person),
      });
    }
    if (person.death?.date || person.death?.place) {
      events.push({
        year: yearOf(person.death?.date),
        place: person.death?.place ?? undefined,
        personId: person.id,
        kind: "record",
        beat: "death",
        confidence: "probable",
        sort: 3,
        title: { he: "פרידה", en: "A farewell" },
        line: deathLine(person),
      });
    }
    for (const residence of person.residences ?? []) {
      if (!residence.place) continue;
      const residenceKind = residenceBeat(residence.type);
      events.push({
        year: yearOf(residence.date) ?? yearOf(person.birth?.date),
        place: residence.place,
        personId: person.id,
        kind: "record",
        beat: residenceKind,
        confidence: "probable",
        sort: 2,
        title:
          residenceKind === "leave"
            ? { he: "יוצאים", en: "Leaving" }
            : residenceKind === "arrive"
              ? { he: "מגיעים", en: "Arriving" }
              : { he: residence.place, en: residence.place },
        line: residenceLine(person, residence.place, residence.type, yearOf(residence.date)),
      });
    }
  }
  for (const event of tree.events ?? []) {
    if (event.type !== "marriage") continue;
    const names = (event.people ?? [])
      .map((id) => people.get(id))
      .filter((person): person is FamilyPerson => Boolean(person));
    events.push({
      year: yearOf(event.date),
      place: event.place ?? undefined,
      personId: event.people?.[0],
      kind: "record",
      beat: "marriage",
      confidence: "probable",
      sort: 1,
      title: { he: "הענפים נפגשים", en: "The lines meet" },
      line: marriageLine(names, event.place, yearOf(event.date)),
    });
  }
  events.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || a.sort - b.sort);
  return events;
}

function residenceBeat(type: string | undefined): BeatKind {
  if (type === "emig" || type === "emigration") return "leave";
  if (type === "immi" || type === "immigration" || type === "arrival") return "arrive";
  return "live";
}

function groupBeats(beats: StoryEvent[]): StoryEvent[][] {
  const groups: StoryEvent[][] = [];
  for (const beat of beats) {
    const open = groups[groups.length - 1];
    const prev = open?.[open.length - 1];
    const fold =
      prev &&
      open.length < 3 &&
      beat.place &&
      prev.place &&
      samePlace(beat.place, prev.place) &&
      beat.year != null &&
      prev.year != null &&
      Math.abs(beat.year - prev.year) <= 8;
    if (fold) open.push(beat);
    else groups.push([beat]);
  }
  return groups;
}

function isIsraelPlace(place: string): boolean {
  const key = place.trim().toLowerCase();
  return ISRAEL.some((name) => key === name || key.includes(name));
}

function chapterFor(group: StoryEvent[], seenDiaspora: boolean): ChapterId {
  const place = group.find((beat) => beat.place)?.place ?? "";
  const leaving = group.some((beat) => beat.beat === "leave" || beat.beat === "arrive");
  if (place && isIsraelPlace(place) && (seenDiaspora || leaving)) return "arrival";
  if (leaving) return "departure";
  if (place && isIsraelPlace(place)) return "arrival";
  return "roots";
}

function sceneTitle(group: StoryEvent[]): TextPair {
  const last = [...group].reverse().find((beat) => beat.beat !== "birth") ?? group[0];
  return last?.title ?? { he: "המסע", en: "The journey" };
}

function yearSpan(start: number | null, end: number | null): string {
  if (start == null) return "—";
  if (end == null || end === start) return String(start);
  return `${start}–${end}`;
}

function takeClaim(
  claims: DossierClaim[],
  place: string | undefined,
  year: number | null,
  used: Set<DossierClaim>,
): DossierClaim | undefined {
  if (!place) return undefined;
  const pool = claims.filter((claim) => !used.has(claim) && samePlace(claim.place, place));
  pool.sort((a, b) => rank(b.confidence) - rank(a.confidence));
  const claim =
    pool.find((item) => {
      const when = yearOf(item.when);
      return when == null || year == null || Math.abs(when - year) <= 80;
    }) ?? pool[0];
  if (claim) used.add(claim);
  return claim;
}

function takeWorld(
  events: WorldEvent[],
  year: number | null,
  used: Set<WorldEvent>,
): WorldEvent | undefined {
  if (year == null) return undefined;
  let best: { event: WorldEvent; distance: number } | undefined;
  for (const event of events) {
    if (used.has(event)) continue;
    const eventYear = Number(event.date.slice(0, 4));
    if (!Number.isFinite(eventYear)) continue;
    const distance = Math.abs(eventYear - year);
    if (distance > 20) continue;
    if (!best || distance < best.distance) best = { event, distance };
  }
  if (!best) return undefined;
  used.add(best.event);
  return best.event;
}

function worldLine(event: WorldEvent): TextPair {
  return clipLine({
    he: `בעולם, לא כדרך של המשפחה: ${event.text.he}`,
    en: `In the world, not as this family's route: ${event.text.en}`,
  });
}

function concreteLine(group: StoryEvent[]): TextPair {
  const kinds = new Set(group.map((beat) => beat.beat));
  if (kinds.has("leave") || kinds.has("arrive")) {
    return {
      he: "הקו על המפה מקווקו: הדרך עצמה לא מתועדת.",
      en: "The line on the map is dotted: the actual road is not documented.",
    };
  }
  if (kinds.has("marriage")) {
    return {
      he: "הנישואים הם הרגע שבו הענפים נפגשים.",
      en: "The marriage is where the branches meet.",
    };
  }
  if (kinds.has("death")) {
    return {
      he: "כאן נגמר מה שהרשומה יודעת לספר.",
      en: "Here the record's account ends.",
    };
  }
  const place = group.find((beat) => beat.place)?.place ?? "";
  return { he: `הרשומה פותחת את הענף ב${place}.`, en: `The record opens this branch in ${place}.` };
}

function groupFacts(
  group: StoryEvent[],
  world: WorldEvent | undefined,
  tree: FamilyTree,
  personId: string | undefined,
): TextPair[] {
  const facts: TextPair[] = group.slice(0, 3).map((beat) => clipLine(beat.line, 90));
  if (world) {
    facts.push(
      clipLine(
        {
          he: `W|${world.date} · ${world.text.he}`,
          en: `W|${world.date} · ${world.text.en}`,
        },
        90,
      ),
    );
  }
  for (const oral of tree.oral_history ?? []) {
    const about = oral.about?.[0];
    if (about && personId && about !== personId) continue;
    facts.push(
      clipLine({ he: `לפי המסופר במשפחה: ${oral.text}`, en: `The family says: ${oral.text}` }, 90),
    );
  }
  return facts;
}

function stampCards(scenes: StoryOutlineScene[]): void {
  const seen = new Set<ChapterId>();
  for (const scene of scenes) {
    if (seen.has(scene.chapter)) continue;
    seen.add(scene.chapter);
    const peers = scenes.filter((item) => item.chapter === scene.chapter);
    const years = peers.map((item) => item.year).filter((year): year is number => year != null);
    const sub = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "";
    const chapter = CHAPTERS[scene.chapter];
    scene.card = { kick: chapter.kick, title: chapter.title, sub: { he: sub, en: sub } };
  }
}

function clipLine(text: TextPair, max = 180): TextPair {
  return { he: clip(text.he, max), en: clip(text.en, max) };
}

function clip(value: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

function hedge(confidence: Confidence, kind: EventKind, text: TextPair): TextPair {
  if (kind === "oral" || confidence === "tradition") {
    return { he: `לפי המסופר במשפחה: ${text.he}`, en: `The family says: ${text.en}` };
  }
  if (kind === "research" && confidence === "probable") {
    return { he: `קרוב לוודאי ש${text.he}`, en: `Most likely, ${text.en}` };
  }
  if (kind === "research" && confidence === "speculative") {
    return { he: `ייתכן ש${text.he}`, en: `Perhaps ${text.en}` };
  }
  return text;
}

function birthLine(person: FamilyPerson): TextPair {
  const name = given(person);
  const place = person.birth?.place;
  const year = yearOf(person.birth?.date);
  const verb = person.sex === "F" ? "נולדה" : person.sex === "M" ? "נולד" : "נולד/ה";
  const whereHe = place ? ` ${heAt(place, "in")}` : "";
  const whenHe = year ? ` ב־${year}` : "";
  const whereEn = place ? ` in ${place}` : "";
  const whenEn = year ? ` in ${year}` : "";
  return { he: `${name} ${verb}${whereHe}${whenHe}.`, en: `${name} was born${whereEn}${whenEn}.` };
}

function deathLine(person: FamilyPerson): TextPair {
  const name = given(person);
  const place = person.death?.place;
  const year = yearOf(person.death?.date);
  const verb = person.sex === "F" ? "נפטרה" : "נפטר";
  return {
    he: `${name} ${verb}${place ? ` ${heAt(place, "in")}` : ""}${year ? ` ב־${year}` : ""}.`,
    en: `${name} died${place ? ` in ${place}` : ""}${year ? ` in ${year}` : ""}.`,
  };
}

function residenceLine(
  person: FamilyPerson,
  place: string,
  type: string | undefined,
  year: number | null,
): TextPair {
  const name = given(person);
  const female = person.sex === "F";
  const whenHe = year ? ` ב־${year}` : "";
  const whenEn = year ? ` in ${year}` : "";
  if (type === "emig" || type === "emigration") {
    return {
      he: `${name} ${female ? "יצאה" : "יצא"} ${heAt(place, "from")}${whenHe}.`,
      en: `${name} left ${place}${whenEn}.`,
    };
  }
  if (type === "immi" || type === "immigration" || type === "arrival") {
    return {
      he: `${name} ${female ? "הגיעה" : "הגיע"} ${heAt(place, "to")}${whenHe}.`,
      en: `${name} arrived in ${place}${whenEn}.`,
    };
  }
  return {
    he: `${name} ${female ? "גרה" : "גר"} ${heAt(place, "in")}${whenHe}.`,
    en: `${name} lived in ${place}${whenEn}.`,
  };
}

function marriageLine(
  people: FamilyPerson[],
  place: string | null | undefined,
  year: number | null,
): TextPair {
  const names = people.map(given).filter(Boolean);
  const pairHe = names.length >= 2 ? `${names[0]} ו${names[1]}` : (names[0] ?? "בני הזוג");
  const pairEn = names.length >= 2 ? `${names[0]} and ${names[1]}` : (names[0] ?? "They");
  return {
    he: `${pairHe} נישאו${place ? ` ${heAt(place, "in")}` : ""}${year ? ` ב־${year}` : ""}.`,
    en: `${pairEn} married${place ? ` in ${place}` : ""}${year ? ` in ${year}` : ""}.`,
  };
}

function given(person: FamilyPerson): string {
  return person.given?.trim() || displayName(person);
}

function heAt(place: string, kind: "in" | "from" | "to"): string {
  const table: Record<string, Record<"in" | "from" | "to", string>> = {
    odessa: { in: "באודסה", from: "מאודסה", to: "לאודסה" },
    warsaw: { in: "בוורשה", from: "מוורשה", to: "לוורשה" },
    haifa: { in: "בחיפה", from: "מחיפה", to: "לחיפה" },
    jerusalem: { in: "בירושלים", from: "מירושלים", to: "לירושלים" },
    "tel aviv": { in: "בתל אביב", from: "מתל אביב", to: "לתל אביב" },
    jaffa: { in: "ביפו", from: "מיפו", to: "ליפו" },
    baghdad: { in: "בבגדאד", from: "מבגדאד", to: "לבגדאד" },
  };
  const known = table[place.trim().toLowerCase()];
  if (known) return known[kind];
  if (kind === "from") return `מ${place}`;
  if (kind === "to") return `ל${place}`;
  return `ב${place}`;
}

function filmTitle(tree: FamilyTree, people: Map<string, FamilyPerson>): TextPair {
  const surname = people.get(tree.subject)?.surname?.trim();
  if (!surname) return { he: "המסע של המשפחה", en: "The family journey" };
  return { he: `המסע של משפחת ${surname}`, en: `The ${surname} family journey` };
}

function rank(confidence: Confidence): number {
  return { speculative: 0, tradition: 1, probable: 2, documented: 3 }[confidence];
}

function takeImage(images: ImageCredit[], place?: string): ImageCredit | undefined {
  if (!place) return undefined;
  const index = images.findIndex((image) => image.place && samePlace(image.place, place));
  if (index < 0) return undefined;
  return images.splice(index, 1)[0];
}

function takeMedia(media: FamilyMedia[], scene: StoryOutlineScene): FamilyMedia[] {
  const ids = new Set(scene.personIds);
  const taken: FamilyMedia[] = [];
  for (let index = media.length - 1; index >= 0; index--) {
    const item = media[index]!;
    const personMatch = item.personExternalId ? ids.has(item.personExternalId) : false;
    const placeMatch = item.stopPlace && scene.place && samePlace(item.stopPlace, scene.place);
    if (personMatch || placeMatch) taken.push(...media.splice(index, 1));
  }
  return orderFamilyMedia(taken);
}

function isPort(point: LonLat): boolean {
  return [
    "Odessa",
    "Haifa",
    "Jaffa",
    "Marseille",
    "Alexandria",
    "Beirut",
    "Ellis Island",
    "Aden",
    "Tripoli",
    "Casablanca",
  ].some((name) => {
    const hit = lookupPlace(name);
    return hit
      ? Math.abs(hit.c[0] - point[0]) < 0.05 && Math.abs(hit.c[1] - point[1]) < 0.05
      : false;
  });
}

function creditRoll(input: StoryInput, scenes: StoryboardScene[]): string[] {
  const lines = ["Natural Earth · public domain · basemap", "Wikimedia Commons · period images"];
  for (const scene of scenes) {
    if (scene.periodImage) {
      lines.push(
        `${scene.periodImage.author || "Unknown"} · ${scene.periodImage.license} · ${scene.periodImage.page}`,
      );
    }
  }
  const seen = new Set<string>();
  for (const media of input.media ?? []) {
    if (seen.has(media.credit)) continue;
    seen.add(media.credit);
    lines.push(`${media.credit} · family photograph`);
  }
  for (const claim of input.claims ?? []) {
    for (const source of claim.sources) lines.push(source);
  }
  return lines;
}
