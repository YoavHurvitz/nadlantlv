import type { Storyboard } from "./story.ts";

/**
 * The Remotion composition this storyboard is for.
 * The original template's composition id is FamilyStory, 1920×1080, 30 fps.
 * Rendering needs Remotion, ffmpeg, and a company license once the organization
 * passes the size threshold: https://www.remotion.dev/license
 * The composition id is FamilyStory (MapStory). Its props are the emitted
 * story, routes, places, meta, and timeline JSON.
 */
export const REMOTION_COMPOSITION = {
  id: "FamilyStory",
  fps: 30,
  width: 1920,
  height: 1080,
  layers: [
    "basemap (Natural Earth, public domain; borders are modern)",
    "representative dotted route, drawn while the scene plays",
    "place labels in an HTML layer so they do not jitter",
    "Commons period image with author, license, and file page",
    "family still or clip (restored, colorized, or animated) with the family's credit",
    "Hebrew or English subtitles from provider timestamps",
    "chapter card, fact chips, ancestry bar",
    "credits",
  ],
} as const;

export const NATURAL_EARTH_ATLAS =
  "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json";

export function renderStoryToFile(storyboard: Storyboard, outFile: string): Promise<never> {
  return Promise.reject(
    new Error(
      `TODO: render ${storyboard.title.en} to ${outFile} with Remotion. A company license is required past Remotion's size threshold (https://www.remotion.dev/license). The storyboard is the input; this function does not download a browser or write a video.`,
    ),
  );
}
