import type { FamilyRows } from "./map";
import type {
  AlbumPatch,
  CreatePhotoInput,
  EnqueueInput,
  JobRecord,
  JobUpdate,
  PhotoPatch,
  PhotoRecord,
  ReportPrefs,
  SaveOriginalInput,
} from "./types";
import { FileJobStore } from "./file-store";
import { SupabaseJobStore } from "./supabase-store";

export interface JobStore {
  readonly kind: "file" | "supabase";
  saveOriginal(input: SaveOriginalInput): Promise<string>;
  createPhotoWithJob(input: CreatePhotoInput): Promise<PhotoRecord>;
  getPhoto(id: string): Promise<PhotoRecord | null>;
  listPhotos(familyId: string): Promise<PhotoRecord[]>;
  listJobs(photoId: string): Promise<JobRecord[]>;
  patchAlbum(photoId: string, patch: AlbumPatch): Promise<PhotoRecord | null>;
  cancelQueuedAnimate(photoId: string): Promise<void>;
  claimNextJob(): Promise<JobRecord | null>;
  claimNextPhotoJob(familyId: string): Promise<JobRecord | null>;
  completeJob(jobId: string, result: unknown, photoPatch: PhotoPatch): Promise<void>;
  failJob(jobId: string, message: string): Promise<void>;
  createFamily(title?: string): Promise<string>;
  enqueue(input: EnqueueInput): Promise<string>;
  getFamilyAccess(familyId: string): Promise<{ id: string; viewTokenHash: string | null } | null>;
  setFamilyViewToken(familyId: string, hash: string): Promise<void>;
  /** Email or E.164 phone, kept with the draft. Nothing is sent. */
  saveFamilyContact(
    familyId: string,
    contact: { channel: "email" | "whatsapp"; value: string },
  ): Promise<void>;
  saveIntake(familyId: string, rows: FamilyRows): Promise<void>;
  getIntake(familyId: string): Promise<Pick<FamilyRows, "people" | "journeyStops">>;
  listFamilyJobs(familyId: string): Promise<JobRecord[]>;
  /** Claims a queued build_story for this family. File-store only in the web app. */
  claimStoryJob(familyId: string): Promise<JobRecord | null>;
  updateJob(jobId: string, update: JobUpdate): Promise<void>;
  getReportPrefs(familyId: string): Promise<ReportPrefs>;
  setReportPrefs(familyId: string, prefs: ReportPrefs): Promise<void>;
}

export function createJobStore(): JobStore {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (url && serviceRoleKey) return new SupabaseJobStore(url, serviceRoleKey);
  return new FileJobStore();
}
