import { mkdir, open, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { dataDir } from "./paths";
import type { JobStore } from "./store";
import type {
  CreatePhotoInput,
  EnqueueInput,
  JobRecord,
  PhotoPatch,
  PhotoRecord,
  SaveOriginalInput,
} from "./types";

type FamilyRow = { id: string; title: string; createdAt: string };

type FileDb = {
  families: FamilyRow[];
  photos: PhotoRecord[];
  jobs: JobRecord[];
};

const empty = (): FileDb => ({ families: [], photos: [], jobs: [] });

function dbPath(): string {
  return path.join(dataDir(), "db.json");
}

async function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const dir = dataDir();
  await mkdir(dir, { recursive: true });
  const lockPath = path.join(dir, "db.lock");

  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const handle = await open(lockPath, "wx");
      try {
        return await fn();
      } finally {
        await handle.close();
        await unlink(lockPath).catch(() => undefined);
      }
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "EEXIST") throw error;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  }

  throw new Error("Timed out waiting for the local job store");
}

async function readDb(): Promise<FileDb> {
  try {
    const raw = await readFile(dbPath(), "utf8");
    return JSON.parse(raw) as FileDb;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return empty();
    throw error;
  }
}

async function writeDb(db: FileDb): Promise<void> {
  const target = dbPath();
  const tmp = `${target}.tmp`;
  await writeFile(tmp, JSON.stringify(db, null, 2));
  await rename(tmp, target);
}

function applyPhotoPatch(photo: PhotoRecord, patch: PhotoPatch): void {
  if (patch.restoredUrl !== undefined) photo.restoredUrl = patch.restoredUrl;
  if (patch.colorizedUrl !== undefined) photo.colorizedUrl = patch.colorizedUrl;
  if (patch.animatedUrl !== undefined) photo.animatedUrl = patch.animatedUrl;
  if (patch.status !== undefined) photo.status = patch.status;
  if (patch.error !== undefined) photo.error = patch.error;
}

export class FileJobStore implements JobStore {
  readonly kind = "file" as const;

  async saveOriginal(input: SaveOriginalInput): Promise<string> {
    if (input.filename.includes("/") || input.filename.includes("..")) {
      throw new Error("Invalid file name");
    }
    const dir = path.join(dataDir(), "media", input.photoId);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, input.filename), input.bytes);
    return `/api/media/${input.photoId}/${input.filename}`;
  }

  async createPhotoWithJob(input: CreatePhotoInput): Promise<PhotoRecord> {
    return withLock(async () => {
      const db = await readDb();
      const now = new Date().toISOString();
      let familyId = input.familyId;
      if (!familyId || !db.families.some((family) => family.id === familyId)) {
        familyId = crypto.randomUUID();
        db.families.push({ id: familyId, title: "Family Journey", createdAt: now });
      }

      const photo: PhotoRecord = {
        id: input.id,
        familyId,
        originalUrl: input.originalUrl,
        restoredUrl: null,
        colorizedUrl: null,
        animatedUrl: null,
        colorize: input.colorize,
        status: "queued",
        error: null,
        createdAt: now,
      };
      db.photos.push(photo);
      db.jobs.push({
        id: crypto.randomUUID(),
        photoId: photo.id,
        familyId,
        step: "restore",
        status: "queued",
        payload: { imageUrl: photo.originalUrl, colorize: photo.colorize },
        result: null,
        error: null,
        createdAt: now,
        startedAt: null,
        finishedAt: null,
      });
      await writeDb(db);
      return photo;
    });
  }

  async getPhoto(id: string): Promise<PhotoRecord | null> {
    return withLock(async () => {
      const db = await readDb();
      return db.photos.find((photo) => photo.id === id) ?? null;
    });
  }

  async jobsForPhoto(photoId: string): Promise<JobRecord[]> {
    return withLock(async () => {
      const db = await readDb();
      return db.jobs
        .filter((job) => job.photoId === photoId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((job) => structuredClone(job));
    });
  }

  async claimNextJob(): Promise<JobRecord | null> {
    return withLock(async () => {
      const db = await readDb();
      const next = db.jobs
        .filter((job) => job.status === "queued")
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
      if (!next) return null;

      next.status = "running";
      next.startedAt = new Date().toISOString();
      const photo = db.photos.find((item) => item.id === next.photoId);
      if (photo && (photo.status === "uploaded" || photo.status === "queued")) {
        photo.status = "processing";
      }
      await writeDb(db);
      return structuredClone(next);
    });
  }

  async completeJob(jobId: string, result: unknown, photoPatch: PhotoPatch): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      const job = db.jobs.find((item) => item.id === jobId);
      if (!job) throw new Error(`Job ${jobId} not found`);
      job.status = "succeeded";
      job.result = result;
      job.error = null;
      job.finishedAt = new Date().toISOString();
      const photo = db.photos.find((item) => item.id === job.photoId);
      if (photo) applyPhotoPatch(photo, photoPatch);
      await writeDb(db);
    });
  }

  async failJob(jobId: string, message: string): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      const job = db.jobs.find((item) => item.id === jobId);
      if (!job) return;
      job.status = "failed";
      job.error = message;
      job.finishedAt = new Date().toISOString();
      const photo = db.photos.find((item) => item.id === job.photoId);
      if (photo) {
        photo.status = "failed";
        photo.error = message;
      }
      await writeDb(db);
    });
  }

  async enqueue(input: EnqueueInput): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      db.jobs.push({
        id: crypto.randomUUID(),
        photoId: input.photoId,
        familyId: input.familyId,
        step: input.step,
        status: "queued",
        payload: input.payload,
        result: null,
        error: null,
        createdAt: new Date().toISOString(),
        startedAt: null,
        finishedAt: null,
      });
      await writeDb(db);
    });
  }
}
