import { createJobStore, type JobRecord, type JobStore, type PhotoPatch } from "@fj/db";
import { buildStoryboard } from "@fj/film/plan";
import { buildStory } from "./build-story.ts";
import {
  createMediaProvider,
  nextPhotoStep,
  runPhotoStep,
  type MediaProvider,
  type PhotoStep,
} from "@fj/pipeline";

function pollInterval(): number {
  const parsed = Number(process.env.WORKER_POLL_MS ?? "2000");
  if (!Number.isFinite(parsed) || parsed < 200) return 2000;
  return parsed;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isPhotoStep(step: JobRecord["step"]): step is PhotoStep {
  return step === "restore" || step === "colorize" || step === "animate";
}

function patchFor(step: PhotoStep, url: string): PhotoPatch {
  if (step === "restore") return { restoredUrl: url, status: "processing" };
  if (step === "colorize") return { colorizedUrl: url, status: "processing" };
  return { animatedUrl: url, status: "ready" };
}

async function processJob(store: JobStore, provider: MediaProvider, job: JobRecord): Promise<void> {
  if (job.step === "build_story") {
    if (!job.familyId) throw new Error("build_story needs a family id");
    if (!job.payload.tree) throw new Error("build_story needs familytree.json in the job payload");
    const result = await buildStory({
      familyId: job.familyId,
      tree: job.payload.tree,
      media: job.payload.media,
      periodImages: job.payload.periodImages,
      claims: job.payload.claims,
      consentNameSearch: job.payload.consentNameSearch,
      lang: job.payload.lang,
    });
    await store.completeJob(job.id, result, {});
    return;
  }

  if (job.step === "assemble") {
    const storyboard = buildStoryboard({
      title: job.payload.title ?? "Family Journey",
      clips: job.payload.clips ?? [],
      route: job.payload.route ?? [],
    });
    await store.completeJob(job.id, storyboard, {});
    return;
  }

  if (!isPhotoStep(job.step)) {
    throw new Error(`Unknown step ${job.step}`);
  }
  if (!job.payload.imageUrl) throw new Error("Job is missing imageUrl");

  const output = await runPhotoStep(provider, job.step, { imageUrl: job.payload.imageUrl });
  await store.completeJob(job.id, { url: output.url }, patchFor(job.step, output.url));

  const next = nextPhotoStep(job.step, job.payload.colorize === true);
  if (!next) return;
  await store.enqueue({
    photoId: job.photoId,
    familyId: job.familyId,
    step: next,
    payload: { ...job.payload, imageUrl: output.url },
  });
}

async function tick(store: JobStore, provider: MediaProvider): Promise<boolean> {
  const job = await store.claimNextJob();
  if (!job) return false;
  try {
    await processJob(store, provider, job);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    console.error(`[fj] job ${job.id} failed: ${message}`);
    await store.failJob(job.id, message);
  }
  return true;
}

export async function startWorker(): Promise<void> {
  const store = createJobStore();
  const provider = createMediaProvider();
  const pollMs = pollInterval();
  console.log(`[fj] worker up (store=${store.kind}, provider=${provider.name})`);

  let stopped = false;
  const stop = () => {
    stopped = true;
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  while (!stopped) {
    try {
      const didWork = await tick(store, provider);
      if (!didWork) await sleep(pollMs);
    } catch (error) {
      console.error("[fj]", error instanceof Error ? error.message : error);
      await sleep(pollMs);
    }
  }

  console.log("[fj] worker stopped");
}
