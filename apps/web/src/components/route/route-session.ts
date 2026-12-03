import type { LonLat } from "@fj/film/geometry";

const KEY = "fj-route-draw";

export type SavedStop = {
  name: string;
  year: string;
  place: LonLat | null;
  ring?: boolean;
};

export type SavedRoute = {
  familyId?: string;
  stops: SavedStop[];
};

export function saveRoute(route: SavedRoute) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(route));
  } catch {
    /* private mode */
  }
}

export function readRoute(): SavedRoute | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedRoute;
    if (!parsed || !Array.isArray(parsed.stops)) return null;
    return parsed;
  } catch {
    return null;
  }
}
