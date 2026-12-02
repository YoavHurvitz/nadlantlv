import { assertPublicImageUrl, requiredEnv } from "./env";
import type { MediaProvider, MediaRequest, MediaResult } from "./types";

type FalBody = {
  image?: { url?: string };
  images?: { url?: string }[];
  video?: { url?: string };
};

/** Used when the matching FAL_*_MODEL env var is empty. Override to swap models. */
const DEFAULT_MODELS = {
  FAL_RESTORE_MODEL: "fal-ai/image-apps-v2/photo-restoration",
  FAL_COLORIZE_MODEL: "fal-ai/ddcolor",
  FAL_ANIMATE_MODEL: "fal-ai/wan/v2.7/image-to-video",
} as const;

function falModel(name: keyof typeof DEFAULT_MODELS): string {
  const override = process.env[name]?.trim();
  return override || DEFAULT_MODELS[name];
}

async function falRun(model: string, imageUrl: string): Promise<MediaResult> {
  assertPublicImageUrl(imageUrl);
  const key = requiredEnv("FAL_KEY");
  const response = await fetch(`https://fal.run/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ image_url: imageUrl }),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`fal ${model} failed (${response.status}) ${detail}`);
  }
  const body = (await response.json()) as FalBody;
  const url = body.video?.url ?? body.image?.url ?? body.images?.[0]?.url;
  if (!url) throw new Error(`fal ${model} returned no media URL`);
  return { url };
}

export class FalProvider implements MediaProvider {
  readonly name = "fal" as const;

  restore(input: MediaRequest): Promise<MediaResult> {
    return falRun(falModel("FAL_RESTORE_MODEL"), input.imageUrl);
  }

  colorize(input: MediaRequest): Promise<MediaResult> {
    return falRun(falModel("FAL_COLORIZE_MODEL"), input.imageUrl);
  }

  animate(input: MediaRequest): Promise<MediaResult> {
    return falRun(falModel("FAL_ANIMATE_MODEL"), input.imageUrl);
  }
}
