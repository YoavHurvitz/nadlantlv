export type AtlasLang = "he" | "en" | "ru";

export type AtlasName = Record<AtlasLang, string>;

export type AtlasKind = "origin" | "waypoint" | "destination" | "second-origin";

/** [longitude, latitude], the same order as the film geometry. */
export type AtlasCoord = [number, number];

export type AtlasStop = {
  id: string;
  name: AtlasName;
  lng: number;
  lat: number;
  year: number | null;
  kind: AtlasKind;
  /** File name under /brand/cities/. Unknown cities use skyline-generic.svg. */
  skyline: string;
};

export type AtlasPlace = {
  id: string;
  name: AtlasName;
  lng: number;
  lat: number;
  skyline: string;
};

export type AtlasDemo = {
  person: AtlasName;
  /** Bend stored on the storyboard route. The map passes it to representativeRoute. */
  bend: number;
  main: AtlasCoord[];
  /** Optional second origin, same dash, drawn after the main route, ending at the arrival. */
  second: AtlasCoord[] | null;
  stops: AtlasStop[];
  places: AtlasPlace[];
};
