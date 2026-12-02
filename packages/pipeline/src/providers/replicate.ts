import { assertPublicImageUrl, requiredEnv } from "./env";
import type { MediaProvider, MediaRequest, MediaResult } from "./types";

type Prediction = {
  status: string;
  output?: unknown;
  error?: string | null;
  urls?: { get?: string };
};

function firstUrl(output: unknown): string | null {
  if (typeof output === "string" && output.length > 0) return output;
  if (Array.isArray(output)) {
    for (const item of output) {
      const found = firstUrl(item);
      if (found) return found;
    }
    return null;
  }
  if (output && typeof output === "object" && "url" in output) {
    const url = (output as { url?: unknown }).url;
    if (typeof url === "string" && url.length > 0) return url;
  }
  return null;
}

async function readPrediction(response: Response, model: string): Promise<Prediction> {
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`replicate ${model} failed (${response.status}) ${detail}`);
  }
  return (await response.json()) as Prediction;
}

async function replicateRun(modelEnv: string, imageUrl: string): Promise<MediaResult> {
  assertPublicImageUrl(imageUrl);
  const model = requiredEnv(modelEnv);
  const token = requiredEnv("REPLICATE_API_TOKEN");
  const imageKey = process.env.REPLICATE_IMAGE_INPUT_KEY?.trim() || "image";
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Prefer: "wait=60",
  };

  let prediction = await readPrediction(
    await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
      method: "POST",
      headers,
      body: JSON.stringify({ input: { [imageKey]: imageUrl } }),
    }),
    model,
  );

  for (
    let attempt = 0;
    attempt < 40 && (prediction.status === "starting" || prediction.status === "processing");
    attempt += 1
  ) {
    const pollUrl = prediction.urls?.get;
    if (!pollUrl) throw new Error(`replicate ${model} returned no poll URL`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    prediction = await readPrediction(
      await fetch(pollUrl, { headers: { Authorization: `Bearer ${token}` } }),
      model,
    );
  }

  if (prediction.status !== "succeeded") {
    throw new Error(
      `replicate ${model} ${prediction.status}${prediction.error ? `: ${prediction.error}` : ""}`,
    );
  }
  const url = firstUrl(prediction.output);
  if (!url) throw new Error(`replicate ${model} returned no media URL`);
  return { url };
}

export class ReplicateProvider implements MediaProvider {
  readonly name = "replicate" as const;

  restore(input: MediaRequest): Promise<MediaResult> {
    return replicateRun("REPLICATE_RESTORE_MODEL", input.imageUrl);
  }

  colorize(input: MediaRequest): Promise<MediaResult> {
    return replicateRun("REPLICATE_COLORIZE_MODEL", input.imageUrl);
  }

  animate(input: MediaRequest): Promise<MediaResult> {
    return replicateRun("REPLICATE_ANIMATE_MODEL", input.imageUrl);
  }
}
