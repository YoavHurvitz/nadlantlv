import { journeyFormToFamilyTree, journeyFormToRows, parseJourneyForm } from "@fj/db/form";
import { buildStoryPackage } from "@fj/film/api";
import { lookupPlace } from "@fj/film/gazetteer";
import { joinRoutes, representativeRoute, type LonLat } from "@fj/film/geometry";

import type { AtlasDemo, AtlasKind, AtlasName, AtlasPlace, AtlasStop } from "./atlas-types";

const NAMES: Record<string, AtlasName> = {
  Kharkiv: { he: "חרקוב", en: "Kharkiv", ru: "Харьков" },
  Moscow: { he: "מוסקבה", en: "Moscow", ru: "Москва" },
  Ashdod: { he: "אשדוד", en: "Ashdod", ru: "Ашдод" },
  Warsaw: { he: "ורשה", en: "Warsaw", ru: "Варшава" },
  Odessa: { he: "אודסה", en: "Odessa", ru: "Одесса" },
  Minsk: { he: "מינסק", en: "Minsk", ru: "Минск" },
  Baghdad: { he: "בגדאד", en: "Baghdad", ru: "Багдад" },
  Casablanca: { he: "קזבלנקה", en: "Casablanca", ru: "Касабланка" },
  Jerusalem: { he: "ירושלים", en: "Jerusalem", ru: "Иерусалим" },
  Haifa: { he: "חיפה", en: "Haifa", ru: "Хайфа" },
  "Tel Aviv": { he: "תל אביב", en: "Tel Aviv", ru: "Тель-Авив" },
};

const SKYLINES: Record<string, string> = {
  Kharkiv: "skyline-kharkiv.svg",
  Moscow: "skyline-moscow.svg",
  Ashdod: "skyline-ashdod.svg",
  Warsaw: "skyline-warsaw.svg",
  Odessa: "skyline-odesa.svg",
  Minsk: "skyline-minsk.svg",
  Baghdad: "skyline-baghdad.svg",
  Casablanca: "skyline-casablanca.svg",
  Jerusalem: "skyline-jerusalem.svg",
  Haifa: "skyline-haifa.svg",
  "Tel Aviv": "skyline-tel-aviv.svg",
  Kyiv: "skyline-kyiv.svg",
  "Addis Ababa": "skyline-addis-ababa.svg",
  "Beer Sheva": "skyline-beer-sheva.svg",
  Tbilisi: "skyline-tbilisi.svg",
  Baku: "skyline-baku.svg",
  Tashkent: "skyline-tashkent.svg",
  Sanaa: "skyline-sanaa.svg",
};

/** Kit mark for a gazetteer city. Cities without one use the generic skyline. */
export function skylineFor(canonical: string): string {
  return SKYLINES[canonical] ?? "skyline-generic.svg";
}

function requirePlace(query: string) {
  const hit = lookupPlace(query);
  if (!hit) throw new Error(`demo place is not in the gazetteer: ${query}`);
  return hit;
}

function routeFromStory(
  tree: ReturnType<typeof journeyFormToFamilyTree>,
  bendOut: { bend: number },
) {
  const { storyboard } = buildStoryPackage({ tree });
  const routes = storyboard.scenes.flatMap((scene) => (scene.map?.route ? [scene.map.route] : []));
  if (!routes.length) throw new Error("build_story did not return a representative route");
  bendOut.bend = routes[0]!.bend;
  const segments = routes.map((route) => representativeRoute(route.pts, route.bend));
  return joinRoutes(segments);
}

/**
 * Demo family from the journey form, placed by the gazetteer and routed by build_story.
 * One route: Kharkiv, Moscow, Ashdod. Optional second origin: Warsaw, ending at Ashdod.
 */
export function getDemoAtlas(): AtlasDemo {
  const parsed = parseJourneyForm({
    preferredLang: "he",
    person: { given: "לריסה", surname: "כהן", sex: "F", birthYear: 1970 },
    places: [
      { place: "חרקוב", year: 1970, kind: "origin" },
      { place: "מוסקבה", year: 1990, kind: "transit" },
      { place: "אשדוד", year: 1991, kind: "arrival" },
    ],
  });
  if (!parsed.ok) throw new Error(parsed.errors.join("; "));

  const rows = journeyFormToRows("demo-larisa", parsed.value);
  if (rows.unplaced.length) throw new Error(`unplaced demo stops: ${rows.unplaced.join(", ")}`);

  const bendBox = { bend: 0.18 };
  const main = routeFromStory(journeyFormToFamilyTree(parsed.value), bendBox);

  const secondParsed = parseJourneyForm({
    preferredLang: "he",
    person: { given: "משה", surname: "כהן", sex: "M", birthYear: 1932 },
    places: [
      { place: "ורשה", year: 1956, kind: "origin" },
      { place: "אשדוד", year: 1991, kind: "arrival" },
    ],
  });
  if (!secondParsed.ok) throw new Error(secondParsed.errors.join("; "));
  const second = routeFromStory(journeyFormToFamilyTree(secondParsed.value), bendBox);

  const stops: AtlasStop[] = rows.journeyStops.map((stop, index) => {
    const known = requirePlace(stop.place_name);
    const last = index === rows.journeyStops.length - 1;
    const kind: AtlasKind = index === 0 ? "origin" : last ? "destination" : "waypoint";
    return {
      id: `main-${index}`,
      name: NAMES[known.name] ?? { he: stop.place_name, en: known.name, ru: known.name },
      lng: stop.lng,
      lat: stop.lat,
      year: stop.year,
      kind,
      skyline: skylineFor(known.name),
    };
  });

  const warsaw = requirePlace("ורשה");
  const secondStop: AtlasStop = {
    id: "second-origin",
    name: NAMES[warsaw.name] ?? { he: "ורשה", en: warsaw.name, ru: warsaw.name },
    lng: warsaw.c[0],
    lat: warsaw.c[1],
    year: 1956,
    kind: "second-origin",
    skyline: skylineFor(warsaw.name),
  };
  stops.splice(1, 0, secondStop);

  const used = new Set(stops.map((stop) => lookupPlace(stop.name.he)?.name ?? stop.name.en));
  const extras = ["אודסה", "מינסק", "בגדאד", "קזבלנקה", "ירושלים", "חיפה", "תל אביב"];
  const places: AtlasPlace[] = [];
  for (const query of extras) {
    const known = requirePlace(query);
    if (used.has(known.name)) continue;
    places.push({
      id: known.name,
      name: NAMES[known.name] ?? { he: query, en: known.name, ru: known.name },
      lng: known.c[0],
      lat: known.c[1],
      skyline: skylineFor(known.name),
    });
  }

  return {
    person: { he: "לריסה", en: "Larisa", ru: "Лариса" },
    bend: bendBox.bend,
    main: main as LonLat[],
    second,
    stops,
    places,
  };
}
