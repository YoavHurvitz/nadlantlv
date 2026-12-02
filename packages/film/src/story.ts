/**
 * One timeline for every branch, in year order, the way family-migration-story tells a migration.
 * Each place scene is a map segment. A Commons picture keeps its credit. A family clip from the
 * photo pipeline sits on the same scene, or on the closing scene if nothing else matched it.
 * Oral history and uncertain research are hedged. Routes are representative, not the exact path.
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
} from "@fj/research";
import { lookupPlace, samePlace } from "./gazetteer.ts";
import { cameraFor, type LonLat } from "./map-geometry.ts";

export type TextPair = { he: string; en: string };

export type StoryOutlineScene = {
  id: string;
  year: number | null;
  place?: string;
  personExternalId?: string;
  title: TextPair;
  line: TextPair;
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
} {
  const outline = buildOutline(input);
  const storyboard = outlineToStoryboard(outline, input);
  return { outline, storyboard, warnings: checkStoryboard(storyboard) };
}

export function buildOutline(input: StoryInput): StoryOutline {
  const people = indexPeople(input.tree);
  const events = collectEvents(input.tree, people);
  const scenes: StoryOutlineScene[] = events.map((event, index) => ({
    id: `sc-${index + 1}`,
    year: event.year,
    place: event.place,
    personExternalId: event.personId,
    title: event.title,
    line: hedge(event.confidence, event.kind, event.line),
    confidence: event.confidence,
  }));
  for (const claim of input.claims ?? []) {
    const line = hedge(claim.confidence, "research", claim.text);
    const host = [...scenes]
      .reverse()
      .find((scene) => scene.place && samePlace(scene.place, claim.place));
    if (host) {
      host.line = { he: `${host.line.he} ${line.he}`, en: `${host.line.en} ${line.en}` };
      if (rank(claim.confidence) < rank(host.confidence)) host.confidence = claim.confidence;
    } else {
      scenes.push({
        id: `sc-claim-${scenes.length + 1}`,
        year: yearOf(claim.when),
        place: claim.place,
        title: { he: claim.place, en: claim.place },
        line,
        confidence: claim.confidence,
      });
    }
  }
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
      yearsLabel: scene.year ? String(scene.year) : "—",
      title: scene.title,
      say: [scene.line],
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

type StoryEvent = {
  year: number | null;
  place?: string;
  personId?: string;
  kind: EventKind;
  confidence: Confidence;
  title: TextPair;
  line: TextPair;
  sort: number;
};

function collectEvents(tree: FamilyTree, people: Map<string, FamilyPerson>): StoryEvent[] {
  const events: StoryEvent[] = [];
  for (const person of tree.people) {
    const name = given(person);
    if (person.birth?.date || person.birth?.place) {
      events.push({
        year: yearOf(person.birth?.date),
        place: person.birth?.place ?? undefined,
        personId: person.id,
        kind: "record",
        confidence: "probable",
        sort: 0,
        title: { he: person.birth?.place ?? name, en: person.birth?.place ?? name },
        line: birthLine(person),
      });
    }
    if (person.death?.date || person.death?.place) {
      events.push({
        year: yearOf(person.death?.date),
        place: person.death?.place ?? undefined,
        personId: person.id,
        kind: "record",
        confidence: "probable",
        sort: 3,
        title: { he: "פרידה", en: "A death" },
        line: deathLine(person),
      });
    }
    for (const residence of person.residences ?? []) {
      if (!residence.place) continue;
      events.push({
        year: yearOf(residence.date) ?? yearOf(person.birth?.date),
        place: residence.place,
        personId: person.id,
        kind: "record",
        confidence: "probable",
        sort: 2,
        title: { he: residence.place, en: residence.place },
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
      confidence: "probable",
      sort: 1,
      title: { he: "נישואים", en: "A marriage" },
      line: marriageLine(names, event.place, yearOf(event.date)),
    });
  }
  for (const oral of tree.oral_history ?? []) {
    const about = oral.about?.[0];
    const person = about ? people.get(about) : undefined;
    events.push({
      year: null,
      place: person?.birth?.place ?? undefined,
      personId: about,
      kind: "oral",
      confidence: "tradition",
      sort: 4,
      title: { he: "מה שסיפרו במשפחה", en: "What the family tells" },
      line: { he: oral.text, en: oral.text },
    });
  }
  events.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || a.sort - b.sort);
  return events;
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
  const taken: FamilyMedia[] = [];
  for (let index = media.length - 1; index >= 0; index--) {
    const item = media[index]!;
    const personMatch = item.personExternalId && item.personExternalId === scene.personExternalId;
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
