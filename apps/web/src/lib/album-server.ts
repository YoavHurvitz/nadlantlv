import { createJobStore, type AlbumPatch, type PhotoRecord } from "@fj/db";
import {
  createMediaProvider,
  followUpStep,
  patchAfterStep,
  runPhotoStep,
  type PhotoStep,
} from "@fj/pipeline";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

function isPhotoStep(step: string): step is PhotoStep {
  return step === "restore" || step === "colorize" || step === "animate";
}

export async function advanceStubFamily(
  familyId: string,
): Promise<{ provider: string; advanced: boolean }> {
  const store = createJobStore();
  if (store.kind === "supabase") return { provider: "edge", advanced: false };

  const provider = createMediaProvider();
  if (provider.name !== "stub") return { provider: provider.name, advanced: false };
  const job = await store.claimNextPhotoJob(familyId);
  if (!job || !isPhotoStep(job.step) || !job.payload.imageUrl) {
    return { provider: provider.name, advanced: false };
  }

  try {
    const colorize = job.payload.colorize === true;
    const output = await runPhotoStep(provider, job.step, { imageUrl: job.payload.imageUrl });
    await store.completeJob(
      job.id,
      { url: output.url },
      patchAfterStep(job.step, output.url, colorize),
    );
    const next = followUpStep(job.step, colorize);
    if (next) {
      await store.enqueue({
        photoId: job.photoId,
        familyId: job.familyId,
        step: next,
        payload: { ...job.payload, imageUrl: output.url },
      });
    }
    return { provider: provider.name, advanced: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "job failed";
    await store.failJob(job.id, message);
    return { provider: provider.name, advanced: false };
  }
}

export async function enqueueAnimate(
  photoId: string,
  retry: boolean,
): Promise<PhotoRecord | { error: string; status: number }> {
  const store = createJobStore();
  const photo = await store.getPhoto(photoId);
  if (!photo) return { error: "not found", status: 404 };
  if (
    photo.restoreChoice === "original" ||
    photo.motion === "still" ||
    photo.motion === "approved"
  ) {
    return photo;
  }

  const jobs = await store.listJobs(photoId);
  const animate = jobs.filter((job) => job.step === "animate");
  if (animate.some((job) => job.status === "queued" || job.status === "running")) return photo;
  if (animate.some((job) => job.status === "succeeded") && !retry) return photo;
  if (photo.animateAttempts >= 2) return { error: "attempts", status: 409 };

  const imageUrl = photo.preferOriginal
    ? photo.originalUrl
    : (photo.colorizedUrl ?? photo.restoredUrl ?? photo.originalUrl);
  await store.enqueue({
    photoId: photo.id,
    familyId: photo.familyId,
    step: "animate",
    payload: { imageUrl, colorize: photo.colorize },
  });
  return (await store.getPhoto(photoId)) ?? photo;
}

export async function requeueRestore(photoId: string): Promise<PhotoRecord | null> {
  const store = createJobStore();
  const photo = await store.getPhoto(photoId);
  if (!photo) return null;
  const jobs = await store.listJobs(photoId);
  const active = jobs.some(
    (job) =>
      (job.step === "restore" || job.step === "colorize") &&
      (job.status === "queued" || job.status === "running"),
  );
  if (active) return photo;
  await store.patchAlbum(photoId, { status: "queued", error: null });
  await store.enqueue({
    photoId: photo.id,
    familyId: photo.familyId,
    step: "restore",
    payload: { imageUrl: photo.originalUrl, colorize: photo.colorize },
  });
  return store.getPhoto(photoId);
}

export async function saveAlbum(photoId: string, patch: AlbumPatch): Promise<PhotoRecord | null> {
  const store = createJobStore();
  if (patch.motion === "still" || patch.restoreChoice === "original") {
    await store.cancelQueuedAnimate(photoId);
    if (patch.restoreChoice === "original" && patch.motion === undefined) patch.motion = "still";
    const current = await store.getPhoto(photoId);
    const jobs = current ? await store.listJobs(photoId) : [];
    const busy = jobs.some(
      (job) =>
        job.status === "running" ||
        ((job.step === "restore" || job.step === "colorize") && job.status === "queued"),
    );
    if (current && !busy && current.status !== "failed") {
      patch = { ...patch, status: "ready", error: null };
    }
  }
  return store.patchAlbum(photoId, patch);
}
