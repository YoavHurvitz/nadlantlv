/**
 * Frame timing for subtitles. The gaps match family-migration-story's gen-vo.mjs
 * (lead, gap, tail, chapter card). Duration comes from the narration provider,
 * which is a stub unless fal.ai or ElevenLabs is configured.
 */
import type { NarrationProvider } from "@fj/research";
import { REMOTION_COMPOSITION } from "./remotion-contract.ts";
import type { Storyboard } from "./story.ts";

const LEAD = 0.7;
const GAP = 0.5;
const TAIL = 1.1;
const CARD_LEAD = 2.1;

export type TimelineLine = {
  sceneId: string;
  text: string;
  fromFrame: number;
  frames: number;
  words: { word: string; startSec: number; endSec: number }[];
};

export type SceneTimeline = {
  id: string;
  fromFrame: number;
  frames: number;
  lines: TimelineLine[];
};

export type FilmTimeline = {
  fps: number;
  totalFrames: number;
  provider: string;
  lang: "he" | "en";
  scenes: SceneTimeline[];
};

export async function narrateStoryboard(
  board: Storyboard,
  provider: NarrationProvider,
  lang: "he" | "en",
): Promise<FilmTimeline> {
  const fps = REMOTION_COMPOSITION.fps;
  const scenes: SceneTimeline[] = [];
  let cursor = 0;
  for (const [index, scene] of board.scenes.entries()) {
    const card = index === 0 || scene.kind === "credits";
    let t = LEAD + (card ? CARD_LEAD : 0);
    const lines: TimelineLine[] = [];
    for (const say of scene.say) {
      const text = say[lang];
      const clip = await provider.synthesize({ text, lang });
      const from = Math.round(t * fps);
      const frames = Math.max(1, Math.ceil(clip.durationSec * fps));
      lines.push({ sceneId: scene.id, text, fromFrame: cursor + from, frames, words: clip.words });
      t += clip.durationSec + GAP;
    }
    const frames = lines.length
      ? Math.ceil((t - GAP + TAIL) * fps)
      : Math.round((scene.dur ?? 6) * fps);
    scenes.push({ id: scene.id, fromFrame: cursor, frames, lines });
    cursor += frames;
  }
  return { fps, totalFrames: cursor, provider: provider.id, lang, scenes };
}
