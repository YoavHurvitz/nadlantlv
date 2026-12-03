import type {
  AlbumPatch,
  CreatePhotoInput,
  EnqueueInput,
  JobRecord,
  PhotoPatch,
  PhotoRecord,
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
}

export function createJobStore(): JobStore {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (url && serviceRoleKey) return new SupabaseJobStore(url, serviceRoleKey);
  return new FileJobStore();
}
