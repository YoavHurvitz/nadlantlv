export type MapPoint = {
  placeName: string;
  lat: number;
  lng: number;
  year?: number;
};

export type FilmClip = {
  src: string;
  title?: string;
  durationInFrames: number;
};

export type KeepsakeFilmProps = {
  title: string;
  clips: FilmClip[];
  route: MapPoint[];
};

export const FPS = 30;
export const TITLE_FRAMES = 90;
export const ROUTE_FRAMES = 120;

export function filmDurationInFrames(props: KeepsakeFilmProps): number {
  const clipFrames = props.clips.reduce((total, clip) => total + clip.durationInFrames, 0);
  return TITLE_FRAMES + clipFrames + ROUTE_FRAMES;
}

export function buildStoryboard(props: KeepsakeFilmProps) {
  return {
    ...props,
    fps: FPS,
    width: 1920,
    height: 1080,
    durationInFrames: filmDurationInFrames(props),
  };
}

/** Sample diaspora route until journey stops are loaded from the database. */
export const sampleFilmProps: KeepsakeFilmProps = {
  title: "Family Journey",
  clips: [],
  route: [
    { placeName: "Warsaw", lat: 52.2297, lng: 21.0122, year: 1924 },
    { placeName: "Marseille", lat: 43.2965, lng: 5.3698, year: 1947 },
    { placeName: "Haifa", lat: 32.794, lng: 34.9896, year: 1948 },
  ],
};
