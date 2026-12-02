import { registerRoot } from "remotion";

import { RemotionRoot } from "./Root";

export { KeepsakeFilm } from "./KeepsakeFilm";
export { RemotionRoot } from "./Root";
export {
  buildStoryboard,
  filmDurationInFrames,
  FPS,
  ROUTE_FRAMES,
  sampleFilmProps,
  TITLE_FRAMES,
} from "./plan";
export type { FilmClip, KeepsakeFilmProps, MapPoint } from "./plan";

registerRoot(RemotionRoot);
