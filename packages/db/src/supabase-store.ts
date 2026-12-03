import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { FamilyRows, JourneyStopInsert, PersonInsert } from "./map";
import type { JobStore } from "./store";
import {
  emptyReportPrefs,
  type AlbumPatch,
  type CreatePhotoInput,
  type EnqueueInput,
  type JobPayload,
  type JobRecord,
  type JobStatus,
  type JobUpdate,
  type PhotoMotion,
  type PhotoPatch,
  type PhotoRecord,
  type PhotoStatus,
  type PipelineStep,
  type ReportPrefs,
  type RestoreChoice,
  type SaveOriginalInput,
} from "./types.ts";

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
  caption?: string | null;
  place_name?: string | null;
  prefer_original?: boolean | null;
  restore_choice?: string | null;
  motion?: string | null;
  animate_attempts?: number | null;
  audio_url?: string | null;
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

function asRestoreChoice(value: string | null | undefined): RestoreChoice {
  if (value === "keep" || value === "original" || value === "pending") return value;
  return "pending";
}

function asMotion(value: string | null | undefined): PhotoMotion {
  if (value === "still" || value === "approved" || value === "pending") return value;
  return "pending";
}

function toPhoto(row: PhotoRow): PhotoRecord {
  const restoreChoice = asRestoreChoice(row.restore_choice);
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
    caption: row.caption ?? null,
    placeName: row.place_name ?? null,
    restoreChoice,
    preferOriginal: restoreChoice === "original" || row.prefer_original === true,
    motion: asMotion(row.motion),
    animateAttempts: row.animate_attempts ?? 0,
    audioUrl: row.audio_url ?? null,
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

function albumUpdate(patch: AlbumPatch): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.caption !== undefined) row.caption = patch.caption;
  if (patch.placeName !== undefined) row.place_name = patch.placeName;
  if (patch.audioUrl !== undefined) row.audio_url = patch.audioUrl;
  if (patch.restoreChoice !== undefined) {
    row.restore_choice = patch.restoreChoice;
    row.prefer_original = patch.restoreChoice === "original";
  }
  if (patch.motion !== undefined) row.motion = patch.motion;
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

    const jobInsert = await this.client
      .from("jobs")
      .insert({
        photo_id: input.id,
        family_id: familyId,
        step: "restore",
        status: "queued",
        payload: { imageUrl: input.originalUrl, colorize: input.colorize },
      })
      .select("id")
      .single();
    fail(jobInsert.error, "enqueue restore");
    await kickEdgeJob((jobInsert.data as { id: string }).id);

    return toPhoto(photoInsert.data as PhotoRow);
  }

  async createFamily(title = "Family Journey"): Promise<string> {
    const id = crypto.randomUUID();
    const created = await this.client.from("families").insert({ id, title });
    fail(created.error, "create family");
    return id;
  }

  async getPhoto(id: string): Promise<PhotoRecord | null> {
    const { data, error } = await this.client.from("photos").select("*").eq("id", id).maybeSingle();
    fail(error, "read photo");
    return data ? toPhoto(data as PhotoRow) : null;
  }

  async listPhotos(familyId: string): Promise<PhotoRecord[]> {
    const { data, error } = await this.client
      .from("photos")
      .select("*")
      .eq("family_id", familyId)
      .order("created_at", { ascending: true });
    fail(error, "list photos");
    return ((data ?? []) as PhotoRow[]).map((row) => toPhoto(row));
  }

  async listJobs(photoId: string): Promise<JobRecord[]> {
    const { data, error } = await this.client
      .from("jobs")
      .select("*")
      .eq("photo_id", photoId)
      .order("created_at", { ascending: true });
    fail(error, "list jobs");
    return ((data ?? []) as JobRow[]).map((row) => toJob(row));
  }

  async patchAlbum(photoId: string, patch: AlbumPatch): Promise<PhotoRecord | null> {
    const row = albumUpdate(patch);
    if (Object.keys(row).length === 0) return this.getPhoto(photoId);
    const { data, error } = await this.client
      .from("photos")
      .update(row)
      .eq("id", photoId)
      .select("*")
      .maybeSingle();
    fail(error, "update album");
    return data ? toPhoto(data as PhotoRow) : null;
  }

  async cancelQueuedAnimate(photoId: string): Promise<void> {
    const { error } = await this.client
      .from("jobs")
      .update({
        status: "failed",
        error: "kept still",
        finished_at: new Date().toISOString(),
      })
      .eq("photo_id", photoId)
      .eq("step", "animate")
      .eq("status", "queued");
    fail(error, "cancel animate");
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

  async claimNextPhotoJob(familyId: string): Promise<JobRecord | null> {
    const queued = await this.client
      .from("jobs")
      .select("*")
      .eq("status", "queued")
      .eq("family_id", familyId)
      .in("step", ["restore", "colorize", "animate"])
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    fail(queued.error, "read photo queue");
    if (!queued.data) return null;

    const claimed = await this.client
      .from("jobs")
      .update({ status: "running", started_at: new Date().toISOString() })
      .eq("id", (queued.data as JobRow).id)
      .eq("status", "queued")
      .select("*")
      .maybeSingle();
    fail(claimed.error, "claim photo job");
    if (!claimed.data) return null;

    const job = toJob(claimed.data as JobRow);
    if (job.photoId) {
      const photo = await this.client
        .from("photos")
        .update({ status: "processing" })
        .eq("id", job.photoId)
        .in("status", ["uploaded", "queued", "ready"]);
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

  async enqueue(input: EnqueueInput): Promise<string> {
    const inserted = await this.client
      .from("jobs")
      .insert({
        photo_id: input.photoId,
        family_id: input.familyId,
        step: input.step,
        status: "queued",
        payload: input.payload,
      })
      .select("id")
      .single();
    if (inserted.error) {
      if (inserted.error.code === "23505") {
        throw new Error("a job for this step is already active");
      }
      fail(inserted.error, "enqueue job");
    }
    const jobId = (inserted.data as { id: string }).id;
    await kickEdgeJob(jobId);
    if (input.step === "animate" && input.photoId) {
      const current = await this.getPhoto(input.photoId);
      if (current) {
        const { error: photoError } = await this.client
          .from("photos")
          .update({
            animate_attempts: current.animateAttempts + 1,
            error: null,
            status: current.status === "failed" ? current.status : "processing",
          })
          .eq("id", input.photoId);
        fail(photoError, "count animate attempt");
      }
    }
    return jobId;
  }

  async getFamilyAccess(
    familyId: string,
  ): Promise<{ id: string; viewTokenHash: string | null } | null> {
    const { data, error } = await this.client
      .from("families")
      .select("id, view_token_hash")
      .eq("id", familyId)
      .maybeSingle();
    fail(error, "read family access");
    if (!data) return null;
    const row = data as { id: string; view_token_hash: string | null };
    return { id: row.id, viewTokenHash: row.view_token_hash };
  }

  async setFamilyViewToken(familyId: string, hash: string): Promise<void> {
    const { error } = await this.client
      .from("families")
      .update({ view_token_hash: hash })
      .eq("id", familyId);
    fail(error, "set view token");
  }

  async saveFamilyContact(
    familyId: string,
    contact: { channel: "email" | "whatsapp"; value: string },
  ): Promise<void> {
    const { error } = await this.client
      .from("families")
      .update({ contact_channel: contact.channel, contact_value: contact.value })
      .eq("id", familyId);
    fail(error, "save family contact");
  }

  async saveIntake(familyId: string, rows: FamilyRows): Promise<void> {
    const clearedPeople = await this.client.from("people").delete().eq("family_id", familyId);
    fail(clearedPeople.error, "clear people");
    const clearedStops = await this.client.from("journey_stops").delete().eq("family_id", familyId);
    fail(clearedStops.error, "clear stops");
    if (rows.people.length) {
      const inserted = await this.client.from("people").insert(
        rows.people.map((person) => ({
          family_id: person.family_id,
          name: person.name,
          relationship: person.relationship,
          birth_year: person.birth_year,
          notes: person.notes,
        })),
      );
      fail(inserted.error, "insert people");
    }
    if (rows.journeyStops.length) {
      const inserted = await this.client.from("journey_stops").insert(
        rows.journeyStops.map((stop) => ({
          family_id: stop.family_id,
          place_name: stop.place_name,
          country: stop.country,
          lat: stop.lat,
          lng: stop.lng,
          year: stop.year,
          sort_order: stop.sort_order,
          note: stop.note,
        })),
      );
      fail(inserted.error, "insert stops");
    }
  }

  async getIntake(familyId: string): Promise<Pick<FamilyRows, "people" | "journeyStops">> {
    const people = await this.client
      .from("people")
      .select("family_id, name, relationship, birth_year, notes")
      .eq("family_id", familyId);
    fail(people.error, "read people");
    const stops = await this.client
      .from("journey_stops")
      .select("family_id, place_name, country, lat, lng, year, sort_order, note")
      .eq("family_id", familyId)
      .order("sort_order", { ascending: true });
    fail(stops.error, "read stops");
    return {
      people: ((people.data ?? []) as PersonInsert[]).map((person) => ({
        family_id: person.family_id,
        name: person.name,
        relationship: person.relationship,
        birth_year: person.birth_year,
        notes: person.notes,
      })),
      journeyStops: ((stops.data ?? []) as JourneyStopInsert[]).map((stop) => ({
        family_id: stop.family_id,
        place_name: stop.place_name,
        country: stop.country,
        lat: stop.lat,
        lng: stop.lng,
        year: stop.year,
        sort_order: stop.sort_order,
        note: stop.note,
      })),
    };
  }

  async listFamilyJobs(familyId: string): Promise<JobRecord[]> {
    const { data, error } = await this.client
      .from("jobs")
      .select("*")
      .eq("family_id", familyId)
      .order("created_at", { ascending: true });
    fail(error, "list family jobs");
    return ((data ?? []) as JobRow[]).map((row) => toJob(row));
  }

  async claimStoryJob(familyId: string): Promise<JobRecord | null> {
    const listed = await this.client
      .from("jobs")
      .select("*")
      .eq("family_id", familyId)
      .eq("step", "build_story")
      .eq("status", "queued")
      .order("created_at", { ascending: false })
      .limit(1);
    fail(listed.error, "find story job");
    const row = (listed.data?.[0] ?? null) as JobRow | null;
    if (!row) return null;
    const claimed = await this.client
      .from("jobs")
      .update({ status: "running", started_at: new Date().toISOString(), error: null })
      .eq("id", row.id)
      .eq("status", "queued")
      .select("*")
      .maybeSingle();
    fail(claimed.error, "claim story job");
    return claimed.data ? toJob(claimed.data as JobRow) : null;
  }

  async updateJob(jobId: string, update: JobUpdate): Promise<void> {
    const row: Record<string, unknown> = {
      status: update.status,
      error: update.error ?? null,
    };
    if (update.payload) row.payload = update.payload;
    if (update.result !== undefined) row.result = update.result;
    const now = new Date().toISOString();
    if (update.status === "succeeded" || update.status === "failed") row.finished_at = now;
    if (update.status === "queued") {
      row.finished_at = null;
      row.started_at = null;
    }
    const { error } = await this.client.from("jobs").update(row).eq("id", jobId);
    fail(error, "update job");
  }

  async getReportPrefs(familyId: string): Promise<ReportPrefs> {
    const { data, error } = await this.client
      .from("families")
      .select("report_prefs")
      .eq("id", familyId)
      .maybeSingle();
    fail(error, "read report prefs");
    return normalizePrefs((data as { report_prefs?: unknown } | null)?.report_prefs);
  }

  async setReportPrefs(familyId: string, prefs: ReportPrefs): Promise<void> {
    const { error } = await this.client
      .from("families")
      .update({ report_prefs: normalizePrefs(prefs) })
      .eq("id", familyId);
    fail(error, "write report prefs");
  }
}

function normalizePrefs(value: unknown): ReportPrefs {
  const record =
    value && typeof value === "object"
      ? (value as { include?: unknown; corrections?: unknown })
      : {};
  const prefs = emptyReportPrefs();
  if (record.include && typeof record.include === "object") {
    for (const [key, flag] of Object.entries(record.include as Record<string, unknown>)) {
      if (/^[\w:.-]{1,80}$/.test(key) && typeof flag === "boolean") prefs.include[key] = flag;
    }
  }
  if (record.corrections && typeof record.corrections === "object") {
    for (const [key, text] of Object.entries(record.corrections as Record<string, unknown>)) {
      if (!/^[\w:.-]{1,80}$/.test(key) || typeof text !== "string") continue;
      const clean = text.replace(/\s+/g, " ").trim().slice(0, 500);
      if (clean) prefs.corrections[key] = clean;
    }
  }
  return prefs;
}

async function kickEdgeJob(jobId: string): Promise<void> {
  const secret = process.env.FJ_DISPATCH_SECRET?.trim();
  const base = process.env.SUPABASE_URL?.trim();
  if (!secret || !base) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    await fetch(`${base.replace(/\/$/, "")}/functions/v1/process-job`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-fj-dispatch": secret,
      },
      body: JSON.stringify({ job_id: jobId }),
      signal: controller.signal,
    });
  } catch {
    // The jobs trigger is the other dispatcher. A missing function must not fail the insert.
  } finally {
    clearTimeout(timer);
  }
}
