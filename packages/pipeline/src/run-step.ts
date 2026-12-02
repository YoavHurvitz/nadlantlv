import type { PhotoStep } from "./steps";
import type { MediaProvider, MediaResult } from "./providers/types";

export async function runPhotoStep(
  provider: MediaProvider,
  step: PhotoStep,
  input: { imageUrl: string },
): Promise<MediaResult> {
  switch (step) {
    case "restore":
      return provider.restore(input);
    case "colorize":
      return provider.colorize(input);
    case "animate":
      return provider.animate(input);
  }
}
