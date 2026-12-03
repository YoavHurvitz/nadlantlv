import { registerRoot } from "remotion";

import { RemotionRoot } from "./Root";

export { KeepsakeFilm } from "./KeepsakeFilm";
export { MapStory, sampleMapStoryProps } from "./MapStory";
export type { MapStoryProps } from "./MapStory";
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
