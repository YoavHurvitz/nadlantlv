import { mkdir, open, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import type { FamilyRows, JourneyStopInsert, PersonInsert } from "./map.ts";
import { dataDir } from "./paths.ts";
import type { JobStore } from "./store";
import type {
  AlbumPatch,
  CreatePhotoInput,
  EnqueueInput,
  JobRecord,
  JobUpdate,
  PhotoPatch,
  PhotoRecord,
  ReportPrefs,
  RestoreChoice,
  PhotoMotion,
  SaveOriginalInput,
} from "./types.ts";

type FamilyRow = {
  id: string;
  title: string;
  createdAt: string;
  viewTokenHash?: string | null;
  people?: PersonInsert[];
  stops?: JourneyStopInsert[];
  reportPrefs?: ReportPrefs;
  contact?: { channel: "email" | "whatsapp"; value: string };
};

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
    const db = JSON.parse(raw) as FileDb;
    db.families = db.families ?? [];
    db.jobs = db.jobs ?? [];
    db.photos = (db.photos ?? []).map((photo) => normalizePhoto(photo));
    return db;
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

const RESTORE: RestoreChoice[] = ["pending", "keep", "original"];
const MOTION: PhotoMotion[] = ["pending", "still", "approved"];
const PHOTO_STEPS = new Set(["restore", "colorize", "animate"]);

function albumDefaults(): Pick<
  PhotoRecord,
  | "caption"
  | "placeName"
  | "preferOriginal"
  | "restoreChoice"
  | "motion"
  | "animateAttempts"
  | "audioUrl"
> {
  return {
    caption: null,
    placeName: null,
    preferOriginal: false,
    restoreChoice: "pending",
    motion: "pending",
    animateAttempts: 0,
    audioUrl: null,
  };
}

function normalizePhoto(photo: PhotoRecord): PhotoRecord {
  const restoreChoice = RESTORE.includes(photo.restoreChoice) ? photo.restoreChoice : "pending";
  const motion = MOTION.includes(photo.motion) ? photo.motion : "pending";
  return {
    ...albumDefaults(),
    ...photo,
    caption: photo.caption ?? null,
    placeName: photo.placeName ?? null,
    restoreChoice,
    preferOriginal: restoreChoice === "original",
    motion,
    animateAttempts: Number.isFinite(photo.animateAttempts) ? photo.animateAttempts : 0,
    audioUrl: photo.audioUrl ?? null,
  };
}

function applyPhotoPatch(photo: PhotoRecord, patch: PhotoPatch): void {
  if (patch.restoredUrl !== undefined) photo.restoredUrl = patch.restoredUrl;
  if (patch.colorizedUrl !== undefined) photo.colorizedUrl = patch.colorizedUrl;
  if (patch.animatedUrl !== undefined) photo.animatedUrl = patch.animatedUrl;
  if (patch.status !== undefined) photo.status = patch.status;
  if (patch.error !== undefined) photo.error = patch.error;
}

function applyAlbumPatch(photo: PhotoRecord, patch: AlbumPatch): void {
  if (patch.caption !== undefined) photo.caption = patch.caption;
  if (patch.placeName !== undefined) photo.placeName = patch.placeName;
  if (patch.audioUrl !== undefined) photo.audioUrl = patch.audioUrl;
  if (patch.restoreChoice !== undefined) {
    photo.restoreChoice = patch.restoreChoice;
    photo.preferOriginal = patch.restoreChoice === "original";
  }
  if (patch.motion !== undefined) photo.motion = patch.motion;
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
        ...albumDefaults(),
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

  async listPhotos(familyId: string): Promise<PhotoRecord[]> {
    return withLock(async () => {
      const db = await readDb();
      return db.photos
        .filter((photo) => photo.familyId === familyId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    });
  }

  async listJobs(photoId: string): Promise<JobRecord[]> {
    return withLock(async () => {
      const db = await readDb();
      return db.jobs
        .filter((job) => job.photoId === photoId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    });
  }

  async patchAlbum(photoId: string, patch: AlbumPatch): Promise<PhotoRecord | null> {
    return withLock(async () => {
      const db = await readDb();
      const photo = db.photos.find((item) => item.id === photoId);
      if (!photo) return null;
      applyAlbumPatch(photo, patch);
      await writeDb(db);
      return structuredClone(photo);
    });
  }

  async cancelQueuedAnimate(photoId: string): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      const now = new Date().toISOString();
      for (const job of db.jobs) {
        if (job.photoId === photoId && job.step === "animate" && job.status === "queued") {
          job.status = "failed";
          job.error = "kept still";
          job.finishedAt = now;
        }
      }
      await writeDb(db);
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

  async claimNextPhotoJob(familyId: string): Promise<JobRecord | null> {
    return withLock(async () => {
      const db = await readDb();
      const next = db.jobs
        .filter(
          (job) =>
            job.status === "queued" &&
            job.familyId === familyId &&
            job.photoId !== null &&
            PHOTO_STEPS.has(job.step),
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
      if (!next) return null;

      next.status = "running";
      next.startedAt = new Date().toISOString();
      const photo = db.photos.find((item) => item.id === next.photoId);
      if (
        photo &&
        (photo.status === "uploaded" || photo.status === "queued" || photo.status === "ready")
      ) {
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

  async createFamily(title = "Family Journey"): Promise<string> {
    return withLock(async () => {
      const db = await readDb();
      const id = crypto.randomUUID();
      db.families.push({ id, title, createdAt: new Date().toISOString() });
      await writeDb(db);
      return id;
    });
  }

  async enqueue(input: EnqueueInput): Promise<string> {
    return withLock(async () => {
      const db = await readDb();
      const now = new Date().toISOString();
      assertNoActiveDuplicate(db, input);
      const id = crypto.randomUUID();
      db.jobs.push({
        id,
        photoId: input.photoId,
        familyId: input.familyId,
        step: input.step,
        status: "queued",
        payload: input.payload,
        result: null,
        error: null,
        createdAt: now,
        startedAt: null,
        finishedAt: null,
      });
      if (input.step === "animate" && input.photoId) {
        const photo = db.photos.find((item) => item.id === input.photoId);
        if (photo) {
          photo.animateAttempts += 1;
          photo.error = null;
          if (photo.status !== "failed") photo.status = "processing";
        }
      }
      await writeDb(db);
      return id;
    });
  }

  async getFamilyAccess(
    familyId: string,
  ): Promise<{ id: string; viewTokenHash: string | null } | null> {
    return withLock(async () => {
      const db = await readDb();
      const family = db.families.find((item) => item.id === familyId);
      if (!family) return null;
      return { id: family.id, viewTokenHash: family.viewTokenHash ?? null };
    });
  }

  async setFamilyViewToken(familyId: string, hash: string): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      const family = db.families.find((item) => item.id === familyId);
      if (!family) throw new Error("family not found");
      family.viewTokenHash = hash;
      await writeDb(db);
    });
  }

  async saveFamilyContact(
    familyId: string,
    contact: { channel: "email" | "whatsapp"; value: string },
  ): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      const family = db.families.find((item) => item.id === familyId);
      if (!family) throw new Error("family not found");
      family.contact = contact;
      await writeDb(db);
    });
  }

  async saveIntake(familyId: string, rows: FamilyRows): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      const family = db.families.find((item) => item.id === familyId);
      if (!family) throw new Error("family not found");
      family.people = rows.people;
      family.stops = rows.journeyStops;
      await writeDb(db);
    });
  }

  async getIntake(familyId: string): Promise<Pick<FamilyRows, "people" | "journeyStops">> {
    return withLock(async () => {
      const db = await readDb();
      const family = db.families.find((item) => item.id === familyId);
      const stops = [...(family?.stops ?? [])].sort((a, b) => a.sort_order - b.sort_order);
      return { people: family?.people ?? [], journeyStops: stops };
    });
  }

  async listFamilyJobs(familyId: string): Promise<JobRecord[]> {
    return withLock(async () => {
      const db = await readDb();
      return db.jobs
        .filter((job) => job.familyId === familyId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    });
  }

  async claimStoryJob(familyId: string): Promise<JobRecord | null> {
    return withLock(async () => {
      const db = await readDb();
      const job = db.jobs
        .filter((item) => item.familyId === familyId && item.step === "build_story")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      if (!job) return null;
      const stale =
        job.status === "running" &&
        job.startedAt != null &&
        Date.now() - Date.parse(job.startedAt) > 4 * 60 * 1000;
      if (job.status !== "queued" && !stale) return null;
      job.status = "running";
      job.startedAt = new Date().toISOString();
      job.error = null;
      await writeDb(db);
      return structuredClone(job);
    });
  }

  async updateJob(jobId: string, update: JobUpdate): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      const job = db.jobs.find((item) => item.id === jobId);
      if (!job) throw new Error(`Job ${jobId} not found`);
      job.status = update.status;
      job.error = update.error ?? null;
      if (update.payload) job.payload = update.payload;
      if (update.result !== undefined) job.result = update.result;
      const now = new Date().toISOString();
      if (update.status === "succeeded" || update.status === "failed") job.finishedAt = now;
      if (update.status === "queued") {
        job.finishedAt = null;
        job.startedAt = null;
      }
      await writeDb(db);
    });
  }

  async getReportPrefs(familyId: string): Promise<ReportPrefs> {
    return withLock(async () => {
      const db = await readDb();
      const family = db.families.find((item) => item.id === familyId);
      return normalizePrefs(family?.reportPrefs);
    });
  }

  async setReportPrefs(familyId: string, prefs: ReportPrefs): Promise<void> {
    await withLock(async () => {
      const db = await readDb();
      const family = db.families.find((item) => item.id === familyId);
      if (!family) throw new Error("family not found");
      family.reportPrefs = normalizePrefs(prefs);
      await writeDb(db);
    });
  }
}

function normalizePrefs(value: ReportPrefs | undefined): ReportPrefs {
  const include: Record<string, boolean> = {};
  const corrections: Record<string, string> = {};
  for (const [key, flag] of Object.entries(value?.include ?? {})) {
    if (safeId(key) && typeof flag === "boolean") include[key] = flag;
  }
  for (const [key, text] of Object.entries(value?.corrections ?? {})) {
    if (!safeId(key) || typeof text !== "string") continue;
    const clean = text.replace(/\s+/g, " ").trim().slice(0, 500);
    if (clean) corrections[key] = clean;
  }
  return { include, corrections };
}

function safeId(value: string): boolean {
  return /^[\w:.-]{1,80}$/.test(value);
}

function assertNoActiveDuplicate(db: FileDb, input: EnqueueInput): void {
  const active = db.jobs.some((job) => {
    if (job.status !== "queued" && job.status !== "running") return false;
    if (input.photoId && job.photoId === input.photoId && job.step === input.step) return true;
    return (
      input.step === "build_story" &&
      job.step === "build_story" &&
      job.familyId === input.familyId &&
      input.familyId !== null
    );
  });
  if (active) throw new Error("a job for this step is already active");
}
