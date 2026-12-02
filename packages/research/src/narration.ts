/**
 * Narration providers. Hebrew and English are first; Russian is on the same interface.
 * The default is a local stub: estimated duration and even word timestamps, no audio upload.
 * fal.ai and ElevenLabs run only when their env vars are set.
 *
 * Hebrew needs Eleven v3 (or later). eleven_multilingual_v2 does not speak Hebrew.
 * Timestamps come from the provider. faster-whisper is not bundled; see asr.ts to
 * compare a transcript the operator already has.
 */
import { postJson, type HttpOptions } from "./http.ts";

export type NarrationLang = "he" | "en" | "ru";

export type NarrationRequest = {
  text: string;
  lang: NarrationLang;
  voice?: string;
};

export type WordStamp = { word: string; startSec: number; endSec: number };

export type NarrationClip = {
  provider: "stub" | "fal" | "elevenlabs";
  lang: NarrationLang;
  stub: boolean;
  /** Remote URL or null when the stub produced no audio. */
  audioUrl: string | null;
  /** Base64 audio from ElevenLabs, when that provider was used. Not logged. */
  audioBase64?: string | null;
  durationSec: number;
  words: WordStamp[];
};

export interface NarrationProvider {
  readonly id: "stub" | "fal" | "elevenlabs";
  readonly languages: NarrationLang[];
  synthesize(input: NarrationRequest): Promise<NarrationClip>;
}

const LANGUAGES: NarrationLang[] = ["he", "en", "ru"];

export const FAL_TTS_MODEL = "fal-ai/elevenlabs/tts/eleven-v3";
export const ELEVENLABS_MODEL = "eleven_v3";
/** Public Rachel voice id from ElevenLabs' own API examples. Override with ELEVENLABS_VOICE_ID. */
export const DEFAULT_ELEVENLABS_VOICE = "21m00Tcm4TlvDq8ikWAM";

export function estimateDuration(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1.2, Math.min(18, words * 0.42 + 0.4));
}

export function evenWordStamps(text: string, durationSec: number): WordStamp[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const slice = durationSec / words.length;
  return words.map((word, index) => ({
    word,
    startSec: round(index * slice),
    endSec: round((index + 1) * slice),
  }));
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export class StubNarration implements NarrationProvider {
  readonly id = "stub" as const;
  readonly languages = LANGUAGES;

  async synthesize(input: NarrationRequest): Promise<NarrationClip> {
    if (!LANGUAGES.includes(input.lang))
      throw new Error(`Unsupported narration language: ${input.lang}`);
    const durationSec = estimateDuration(input.text);
    return {
      provider: "stub",
      lang: input.lang,
      stub: true,
      audioUrl: null,
      durationSec,
      words: evenWordStamps(input.text, durationSec),
    };
  }
}

export function falSpeechRequest(
  input: NarrationRequest,
  env: NodeJS.ProcessEnv = process.env,
): {
  url: string;
  body: Record<string, unknown>;
} {
  const key = env.FAL_KEY?.trim();
  if (!key) throw new Error("FAL_KEY is not set");
  const model = env.FAL_TTS_MODEL?.trim() || FAL_TTS_MODEL;
  return {
    url: `https://fal.run/${model}`,
    body: {
      text: input.text,
      voice: input.voice || "Rachel",
      language_code: input.lang,
      timestamps: true,
    },
  };
}

export function elevenSpeechRequest(
  input: NarrationRequest,
  env: NodeJS.ProcessEnv = process.env,
): {
  url: string;
  body: Record<string, unknown>;
} {
  const key = env.ELEVENLABS_API_KEY?.trim();
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set");
  const voice = input.voice || env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE;
  const model = env.ELEVENLABS_MODEL?.trim() || ELEVENLABS_MODEL;
  return {
    url: `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps`,
    body: { text: input.text, model_id: model },
  };
}

type LooseStamp = {
  word?: string;
  text?: string;
  character?: string;
  start?: number;
  end?: number;
  start_time?: number;
  end_time?: number;
};

export function stampsFromUnknown(
  value: unknown,
  fallbackText: string,
  durationSec: number,
): WordStamp[] {
  if (!Array.isArray(value) || value.length === 0) return evenWordStamps(fallbackText, durationSec);
  const first = value[0] as LooseStamp;
  if (typeof first === "object" && first && ("word" in first || "text" in first)) {
    return (value as LooseStamp[]).flatMap((stamp) => {
      const word = stamp.word ?? stamp.text;
      const start = stamp.start ?? stamp.start_time;
      const end = stamp.end ?? stamp.end_time;
      if (!word || start == null || end == null) return [];
      return [{ word, startSec: start, endSec: end }];
    });
  }
  return evenWordStamps(fallbackText, durationSec);
}

export function wordsFromCharacterAlignment(
  alignment:
    | {
        characters?: string[];
        character_start_times_seconds?: number[];
        character_end_times_seconds?: number[];
      }
    | null
    | undefined,
): WordStamp[] {
  const chars = alignment?.characters ?? [];
  const starts = alignment?.character_start_times_seconds ?? [];
  const ends = alignment?.character_end_times_seconds ?? [];
  const words: WordStamp[] = [];
  let current = "";
  let start = 0;
  let end = 0;
  const flush = () => {
    if (!current.trim()) return;
    words.push({ word: current, startSec: round(start), endSec: round(end) });
    current = "";
  };
  chars.forEach((character, index) => {
    if (character.trim() === "") {
      flush();
      return;
    }
    if (!current) start = starts[index] ?? end;
    current += character;
    end = ends[index] ?? start;
  });
  flush();
  return words;
}

export class FalNarration implements NarrationProvider {
  readonly id = "fal" as const;
  readonly languages = LANGUAGES;
  private readonly options: HttpOptions & { env?: NodeJS.ProcessEnv };

  constructor(options: HttpOptions & { env?: NodeJS.ProcessEnv } = {}) {
    this.options = options;
  }

  async synthesize(input: NarrationRequest): Promise<NarrationClip> {
    const env = this.options.env ?? process.env;
    const request = falSpeechRequest(input, env);
    const payload = (await postJson(
      request.url,
      request.body,
      { Authorization: `Key ${env.FAL_KEY}` },
      this.options,
    )) as {
      audio?: { url?: string };
      timestamps?: unknown;
    };
    const words = stampsFromUnknown(payload.timestamps, input.text, estimateDuration(input.text));
    const durationSec = words.length
      ? words[words.length - 1]!.endSec
      : estimateDuration(input.text);
    return {
      provider: "fal",
      lang: input.lang,
      stub: false,
      audioUrl: payload.audio?.url ?? null,
      durationSec,
      words,
    };
  }
}

export class ElevenLabsNarration implements NarrationProvider {
  readonly id = "elevenlabs" as const;
  readonly languages = LANGUAGES;
  private readonly options: HttpOptions & { env?: NodeJS.ProcessEnv };

  constructor(options: HttpOptions & { env?: NodeJS.ProcessEnv } = {}) {
    this.options = options;
  }

  async synthesize(input: NarrationRequest): Promise<NarrationClip> {
    const env = this.options.env ?? process.env;
    const request = elevenSpeechRequest(input, env);
    const payload = (await postJson(
      request.url,
      request.body,
      { "xi-api-key": env.ELEVENLABS_API_KEY! },
      this.options,
    )) as {
      audio_base64?: string;
      alignment?: {
        characters?: string[];
        character_start_times_seconds?: number[];
        character_end_times_seconds?: number[];
      };
    };
    const words = wordsFromCharacterAlignment(payload.alignment);
    const durationSec = words.length
      ? words[words.length - 1]!.endSec
      : estimateDuration(input.text);
    return {
      provider: "elevenlabs",
      lang: input.lang,
      stub: false,
      audioUrl: null,
      audioBase64: payload.audio_base64 ?? null,
      durationSec,
      words: words.length ? words : evenWordStamps(input.text, durationSec),
    };
  }
}

export function createNarrationProvider(
  env: NodeJS.ProcessEnv = process.env,
  options: HttpOptions = {},
): NarrationProvider {
  const choice = (env.NARRATION_PROVIDER ?? "stub").toLowerCase();
  if (choice === "fal" && env.FAL_KEY?.trim()) return new FalNarration({ ...options, env });
  if (choice === "elevenlabs" && env.ELEVENLABS_API_KEY?.trim())
    return new ElevenLabsNarration({ ...options, env });
  return new StubNarration();
}
