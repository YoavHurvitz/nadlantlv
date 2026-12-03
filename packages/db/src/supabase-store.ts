import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { JobStore } from "./store";
import type {
  CreatePhotoInput,
  EnqueueInput,
  JobPayload,
  JobRecord,
  JobStatus,
  PhotoPatch,
  PhotoRecord,
  PhotoStatus,
  PipelineStep,
  SaveOriginalInput,
} from "./types";

const BUCKET = "photos";

type PhotoRow = {
  id: string;
  family_id: string;
  original_url: string;
  restored_url: string | null;
  colorized_url: string | null;
  animated_url: string | null;
  colorize: boolean;
  status: PhotoStatus;
  error: string | null;
  created_at: string;
};

type JobRow = {
  id: string;
  photo_id: string | null;
  family_id: string | null;
  step: PipelineStep;
  status: JobStatus;
  payload: unknown;
  result: unknown;
  error: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
};

function fail(error: { message: string } | null, action: string): void {
  if (error) throw new Error(`${action}: ${error.message}`);
}

function asPayload(value: unknown): JobPayload {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as JobPayload;
}

function toPhoto(row: PhotoRow): PhotoRecord {
  return {
    id: row.id,
    familyId: row.family_id,
    originalUrl: row.original_url,
    restoredUrl: row.restored_url,
    colorizedUrl: row.colorized_url,
    animatedUrl: row.animated_url,
    colorize: row.colorize,
    status: row.status,
    error: row.error,
    createdAt: row.created_at,
  };
}

function toJob(row: JobRow): JobRecord {
  return {
    id: row.id,
    photoId: row.photo_id,
    familyId: row.family_id,
    step: row.step,
    status: row.status,
    payload: asPayload(row.payload),
    result: row.result,
    error: row.error,
    createdAt: row.created_at,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
  };
}

function photoUpdate(patch: PhotoPatch): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.restoredUrl !== undefined) row.restored_url = patch.restoredUrl;
  if (patch.colorizedUrl !== undefined) row.colorized_url = patch.colorizedUrl;
  if (patch.animatedUrl !== undefined) row.animated_url = patch.animatedUrl;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.error !== undefined) row.error = patch.error;
  return row;
}

export class SupabaseJobStore implements JobStore {
  readonly kind = "supabase" as const;
  private readonly client: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async saveOriginal(input: SaveOriginalInput): Promise<string> {
    if (input.filename.includes("/") || input.filename.includes("..")) {
      throw new Error("Invalid file name");
    }
    const objectPath = `${input.photoId}/${input.filename}`;
    const { error } = await this.client.storage.from(BUCKET).upload(objectPath, input.bytes, {
      contentType: input.contentType,
      upsert: true,
    });
    fail(error, "upload original");
    const { data } = this.client.storage.from(BUCKET).getPublicUrl(objectPath);
    return data.publicUrl;
  }

  async createPhotoWithJob(input: CreatePhotoInput): Promise<PhotoRecord> {
    let familyId = input.familyId;
    if (familyId) {
      const existing = await this.client
        .from("families")
        .select("id")
        .eq("id", familyId)
        .maybeSingle();
      fail(existing.error, "read family");
      if (!existing.data) familyId = undefined;
    }
    if (!familyId) {
      familyId = crypto.randomUUID();
      const created = await this.client
        .from("families")
        .insert({ id: familyId, title: "Family Journey" });
      fail(created.error, "create family");
    }

    const photoInsert = await this.client
      .from("photos")
      .insert({
        id: input.id,
        family_id: familyId,
        original_url: input.originalUrl,
        colorize: input.colorize,
        status: "queued",
      })
      .select("*")
      .single();
    fail(photoInsert.error, "create photo");

    const jobInsert = await this.client.from("jobs").insert({
      photo_id: input.id,
      family_id: familyId,
      step: "restore",
      status: "queued",
      payload: { imageUrl: input.originalUrl, colorize: input.colorize },
    });
    fail(jobInsert.error, "enqueue restore");

    return toPhoto(photoInsert.data as PhotoRow);
  }

  async getPhoto(id: string): Promise<PhotoRecord | null> {
    const { data, error } = await this.client.from("photos").select("*").eq("id", id).maybeSingle();
    fail(error, "read photo");
    return data ? toPhoto(data as PhotoRow) : null;
  }

  async jobsForPhoto(photoId: string): Promise<JobRecord[]> {
    const { data, error } = await this.client
      .from("jobs")
      .select("*")
      .eq("photo_id", photoId)
      .order("created_at", { ascending: true });
    fail(error, "read photo jobs");
    return ((data ?? []) as JobRow[]).map(toJob);
  }

  async claimNextJob(): Promise<JobRecord | null> {
    const queued = await this.client
      .from("jobs")
      .select("*")
      .eq("status", "queued")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    fail(queued.error, "read queue");
    if (!queued.data) return null;

    const claimed = await this.client
      .from("jobs")
      .update({ status: "running", started_at: new Date().toISOString() })
      .eq("id", (queued.data as JobRow).id)
      .eq("status", "queued")
      .select("*")
      .maybeSingle();
    fail(claimed.error, "claim job");
    if (!claimed.data) return null;

    const job = toJob(claimed.data as JobRow);
    if (job.photoId) {
      const photo = await this.client
        .from("photos")
        .update({ status: "processing" })
        .eq("id", job.photoId)
        .in("status", ["uploaded", "queued"]);
      fail(photo.error, "mark photo processing");
    }
    return job;
  }

  async completeJob(jobId: string, result: unknown, photoPatch: PhotoPatch): Promise<void> {
    const jobUpdate = await this.client
      .from("jobs")
      .update({
        status: "succeeded",
        result,
        error: null,
        finished_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .select("photo_id")
      .single();
    fail(jobUpdate.error, "complete job");

    const patch = photoUpdate(photoPatch);
    const photoId = (jobUpdate.data as { photo_id: string | null }).photo_id;
    if (photoId && Object.keys(patch).length > 0) {
      const photo = await this.client.from("photos").update(patch).eq("id", photoId);
      fail(photo.error, "update photo");
    }
  }

  async failJob(jobId: string, message: string): Promise<void> {
    const jobUpdate = await this.client
      .from("jobs")
      .update({
        status: "failed",
        error: message,
        finished_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .select("photo_id")
      .maybeSingle();
    fail(jobUpdate.error, "fail job");
    const photoId = (jobUpdate.data as { photo_id: string | null } | null)?.photo_id;
    if (!photoId) return;
    const photo = await this.client
      .from("photos")
      .update({ status: "failed", error: message })
      .eq("id", photoId);
    fail(photo.error, "mark photo failed");
  }

  async enqueue(input: EnqueueInput): Promise<void> {
    const { error } = await this.client.from("jobs").insert({
      photo_id: input.photoId,
      family_id: input.familyId,
      step: input.step,
      status: "queued",
      payload: input.payload,
    });
    fail(error, "enqueue job");
  }
}
