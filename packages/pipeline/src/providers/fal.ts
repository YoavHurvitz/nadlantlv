import { falEndpoint, falQueueBody } from "../fal-models.ts";
import { assertPublicImageUrl, requiredEnv } from "./env";
import type { PhotoStep } from "../steps.ts";
import type { MediaProvider, MediaRequest, MediaResult } from "./types";

type FalBody = {
  image?: { url?: string };
  images?: { url?: string }[];
  video?: { url?: string };
};

async function falRun(step: PhotoStep, imageUrl: string): Promise<MediaResult> {
  assertPublicImageUrl(imageUrl);
  const key = requiredEnv("FAL_KEY");
  const model = falEndpoint(step, process.env);
  const response = await fetch(`https://fal.run/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(falQueueBody(step, imageUrl)),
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
    return falRun("restore", input.imageUrl);
  }

  colorize(input: MediaRequest): Promise<MediaResult> {
    return falRun("colorize", input.imageUrl);
  }

  animate(input: MediaRequest): Promise<MediaResult> {
    return falRun("animate", input.imageUrl);
  }
}
