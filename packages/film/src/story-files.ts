/**
 * story.json, routes.json, places.json, meta.json, and timeline.json.
 * Adapted from family-migration-story assets/template/src/data (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * Hebrew is the language on screen. English stays on the storyboard.
 */
import type { Storyboard, StoryboardScene } from "./story.ts";
import { FPS, routeDrawFrames } from "./motion.ts";

export type StoryImage = {
  line: number;
  key: string;
  caption: string;
  src?: string;
  author: string;
  license: string;
  page: string;
  /** A restored or animated family clip, beside a Commons credit. */
  family: boolean;
};

export type StoryJsonScene = {
  id: string;
  part: string;
  b: string;
  years: string;
  title: string;
  cam: [number, number, number, number];
  places?: string[];
  focus?: string[];
  routes?: [string, number, number][];
  facts?: string[];
  say: string[];
  imgs?: StoryImage[];
  cardKick?: string;
  card?: string;
  cardSub?: string;
  origins?: [string, number, string][];
  credits?: boolean;
  dur?: number;
};

export type RouteJson = {
  id: string;
  b: string;
  pts: [number, number][];
  dotted: true;
  boat: boolean;
  bend: number;
};

export type PlaceJson = {
  n: string;
  c: [number, number];
  b: string;
  dx: number;
  dy: number;
  anchor: "start" | "end";
};

export type MetaJson = {
  lang: "he";
  title: string;
  ui: {
    route: string;
    sources: string;
    publicDomain: string;
    noRestrictions: string;
    commons: string;
  };
  sourcesText: string;
};

export type TimelineJson = {
  fps: number;
  total: number;
  voice: string;
  scenes: {
    id: string;
    from: number;
    frames: number;
    lines: { file: string; text: string; from: number; frames: number }[];
  }[];
};

export type StoryFiles = {
  story: StoryJsonScene[];
  routes: RouteJson[];
  places: Record<string, PlaceJson>;
  meta: MetaJson;
  timeline: TimelineJson;
};

export function emitStoryFiles(board: Storyboard): StoryFiles {
  const places: Record<string, PlaceJson> = {};
  const routes: RouteJson[] = [];
  const routeIds = new Set<string>();
  const story = board.scenes.map((scene) => toStoryScene(scene, places, routes, routeIds));
  return {
    story,
    routes,
    places,
    meta: {
      lang: "he",
      title: board.title.he,
      ui: {
        route: board.ui.he.he,
        sources: "מקורות",
        publicDomain: "נחלת הכלל",
        noRestrictions: "בלי הגבלות",
        commons: "ויקישיתוף",
      },
      sourcesText: board.sourcesText.he,
    },
    timeline: estimateTimeline(story),
  };
}

function toStoryScene(
  scene: StoryboardScene,
  places: Record<string, PlaceJson>,
  routes: RouteJson[],
  routeIds: Set<string>,
): StoryJsonScene {
  const branch = slug(scene.place ?? scene.chapter ?? "all");
  for (const place of scene.map?.places ?? []) {
    if (!place.c) continue;
    const key = keyFor(place.name, places);
    if (!places[key]) {
      places[key] = {
        n: place.name,
        c: place.c,
        b: branch,
        dx: 14,
        dy: 10,
        anchor: "start",
      };
    }
  }
  const route = scene.map?.route;
  if (route && !routeIds.has(route.id)) {
    routeIds.add(route.id);
    routes.push({
      id: route.id,
      b: branch,
      pts: route.pts,
      dotted: true,
      boat: route.boat,
      bend: route.bend,
    });
  }
  const say = scene.say.map((line) => line.he);
  const imgs: StoryImage[] = [];
  if (scene.periodImage) {
    imgs.push({
      line: 0,
      key: scene.periodImage.key,
      caption: scene.periodImage.caption.he,
      src: scene.periodImage.file,
      author: scene.periodImage.author,
      license: scene.periodImage.license,
      page: scene.periodImage.page,
      family: false,
    });
  }
  scene.familyMedia.forEach((media, index) => {
    imgs.push({
      line: Math.min(index, Math.max(0, say.length - 1)),
      key: media.id,
      caption: media.caption?.he || media.credit,
      src: media.src,
      author: media.credit,
      license: "family",
      page: media.src,
      family: true,
    });
  });
  const placeKey = scene.place ? keyFor(scene.place, places) : undefined;
  return {
    id: scene.id,
    part: scene.place ? `ענף ${scene.place}` : scene.title.he,
    b: scene.kind === "credits" ? "all" : branch,
    years: scene.yearsLabel,
    title: scene.title.he,
    cam: scene.map?.cam ?? [-12, 28, 56, 58],
    places: placeKey ? [placeKey] : [],
    focus: placeKey ? [placeKey] : [],
    routes: route ? [[route.id, 0, 1]] : undefined,
    facts: scene.facts.map((fact) => fact.he),
    say,
    imgs,
    cardKick: scene.card?.kick.he,
    card: scene.card?.title.he,
    cardSub: scene.card?.sub.he,
    origins: scene.origins?.map((row) => [row.place, row.share, slug(row.place)]),
    credits: scene.kind === "credits",
    dur: scene.dur,
  };
}

function estimateTimeline(story: StoryJsonScene[]): TimelineJson {
  const draw = routeDrawFrames(FPS);
  let cursor = 0;
  const scenes = story.map((scene) => {
    const card = scene.card ? 63 : 0;
    let at = 21 + card;
    const lines = scene.say.map((text) => {
      const frames = Math.max(draw, Math.ceil((text.length / 12) * FPS));
      const line = { file: "", text, from: at, frames };
      at += frames + 15;
      return line;
    });
    const frames = Math.max(at + 33, draw + card, scene.dur ? scene.dur * FPS : 0);
    const entry = { id: scene.id, from: cursor, frames, lines };
    cursor += frames;
    return entry;
  });
  return { fps: FPS, total: Math.max(1, cursor), voice: "", scenes };
}

function keyFor(name: string, places: Record<string, PlaceJson>): string {
  const found = Object.entries(places).find(([, place]) => place.n === name);
  if (found) return found[0];
  const base = slug(name);
  let key = base;
  let n = 2;
  while (places[key]) {
    key = `${base}-${n}`;
    n += 1;
  }
  return key;
}

function slug(value: string): string {
  const folded = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return folded || "place";
}
