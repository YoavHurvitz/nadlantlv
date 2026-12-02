import type { MediaProvider, MediaRequest, MediaResult } from "./types";

/**
 * No model call. The same image URL is returned for every step.
 * The web UI treats a non-video result as a still preview.
 */
export class StubProvider implements MediaProvider {
  readonly name = "stub" as const;

  restore(input: MediaRequest): Promise<MediaResult> {
    return Promise.resolve({ url: input.imageUrl });
  }

  colorize(input: MediaRequest): Promise<MediaResult> {
    return Promise.resolve({ url: input.imageUrl });
  }

  animate(input: MediaRequest): Promise<MediaResult> {
    return Promise.resolve({ url: input.imageUrl });
  }
}
