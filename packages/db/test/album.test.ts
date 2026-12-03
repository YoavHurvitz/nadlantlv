import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { FileJobStore } from "../src/file-store.ts";

test("album choices stay on the photo and animation is a separate job", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "fj-album-"));
  process.env.DATA_DIR = dir;
  const store = new FileJobStore();
  const photo = await store.createPhotoWithJob({
    id: crypto.randomUUID(),
    originalUrl: "/api/media/original.jpg",
    colorize: true,
  });

  const queued = await store.listJobs(photo.id);
  assert.equal(queued.length, 1);
  assert.equal(queued[0]?.step, "restore");

  const claimed = await store.claimNextPhotoJob(photo.familyId);
  assert.equal(claimed?.step, "restore");
  await store.completeJob(
    claimed!.id,
    { url: photo.originalUrl },
    {
      restoredUrl: photo.originalUrl,
      status: "processing",
    },
  );
  await store.enqueue({
    photoId: photo.id,
    familyId: photo.familyId,
    step: "colorize",
    payload: { imageUrl: photo.originalUrl, colorize: true },
  });

  const kept = await store.patchAlbum(photo.id, {
    restoreChoice: "keep",
    caption: "בחצר",
    placeName: "אשדוד",
  });
  assert.equal(kept?.restoreChoice, "keep");
  assert.equal(kept?.preferOriginal, false);
  assert.equal(kept?.placeName, "אשדוד");

  await store.enqueue({
    photoId: photo.id,
    familyId: photo.familyId,
    step: "animate",
    payload: { imageUrl: photo.originalUrl, colorize: true },
  });
  const once = await store.getPhoto(photo.id);
  assert.equal(once?.animateAttempts, 1);
  assert.equal(once?.status, "processing");

  await store.cancelQueuedAnimate(photo.id);
  const jobs = await store.listJobs(photo.id);
  const animate = jobs.find((job) => job.step === "animate");
  assert.equal(animate?.status, "failed");
  assert.equal(animate?.error, "kept still");

  const still = await store.patchAlbum(photo.id, { motion: "still", status: "ready", error: null });
  assert.equal(still?.motion, "still");
  assert.equal(still?.status, "ready");

  const listed = await store.listPhotos(photo.familyId);
  assert.equal(listed.length, 1);
  assert.equal(listed[0]?.caption, "בחצר");
});

test("screen 4.2 wait line is the cracks-and-stains sentence", async () => {
  const hePath = path.resolve(import.meta.dirname, "../../../apps/web/messages/he.json");
  const messages = JSON.parse(await readFile(hePath, "utf8")) as {
    Album: { waitRestore: string };
  };
  assert.equal(messages.Album.waitRestore, "מעבירים יד קלה על הסדקים והכתמים.");
});
