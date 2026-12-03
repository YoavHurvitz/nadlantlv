/**
 * fal.ai endpoints for the photo steps.
 * Prices were read from each model's llms.txt page on 2026-12-03.
 * CodeFormer is not used: the upstream S-Lab license is non-commercial.
 */
import type { PhotoStep } from "./steps.ts";

export type FalModelChoice = {
  id: string;
  /** List price from the model page. A real bill depends on image size. */
  price: string;
};

export const FAL_MODELS: Record<PhotoStep, FalModelChoice> = {
  restore: {
    id: "fal-ai/image-apps-v2/photo-restoration",
    price: "$0.04 per image",
  },
  colorize: {
    id: "fal-ai/ddcolor",
    price: "$0.001 per megapixel",
  },
  animate: {
    id: "fal-ai/ltx-video/image-to-video",
    price: "$0.02 per video (about 5 seconds)",
  },
};

const ENV_OVERRIDE: Record<PhotoStep, string> = {
  restore: "FAL_RESTORE_MODEL",
  colorize: "FAL_COLORIZE_MODEL",
  animate: "FAL_ANIMATE_MODEL",
};

/** Fixed camera, slight motion. The positive prompt does not ask the picture to breathe or zoom. */
export const FAL_ANIMATE_PROMPT =
  "A family photograph held still. A slight, slow movement in the scene, as if the moment continued for a second. The camera does not move.";

export const FAL_ANIMATE_NEGATIVE =
  "zoom, dolly, crash zoom, pulse, breathing, morph, face warp, talking, fast motion, camera shake, low quality, deformed";

export function falEndpoint(
  step: PhotoStep,
  env: Partial<Record<(typeof ENV_OVERRIDE)[PhotoStep], string>> = {},
): string {
  const override = env[ENV_OVERRIDE[step]]?.trim();
  return override || FAL_MODELS[step].id;
}

export function falQueueBody(step: PhotoStep, imageUrl: string): Record<string, unknown> {
  if (step === "restore") {
    return {
      image_url: imageUrl,
      remove_scratches: true,
      fix_colors: false,
      enhance_resolution: true,
    };
  }
  if (step === "colorize") return { image_url: imageUrl };
  return {
    image_url: imageUrl,
    prompt: FAL_ANIMATE_PROMPT,
    negative_prompt: FAL_ANIMATE_NEGATIVE,
  };
}
