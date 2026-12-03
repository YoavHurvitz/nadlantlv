import type { FamilyMedia, PipelineStep } from "@fj/pipeline";
import type { DossierClaim, FamilyTree, ImageCredit } from "@fj/research";

export type { PipelineStep };

export type PhotoStatus = "uploaded" | "queued" | "processing" | "ready" | "failed";

export type RestoreChoice = "pending" | "keep" | "original";

export type PhotoMotion = "pending" | "still" | "approved";

export type JobStatus = "queued" | "running" | "succeeded" | "failed";

export type FilmClipPayload = {
  src: string;
  title?: string;
  durationInFrames: number;
};

export type RouteStopPayload = {
  placeName: string;
  lat: number;
  lng: number;
  year?: number;
};

export type JobPayload = {
  imageUrl?: string;
  colorize?: boolean;
  title?: string;
  clips?: FilmClipPayload[];
  route?: RouteStopPayload[];
  /** User-entered or GEDCOM tree for the build_story job. Not a FamilySearch payload. */
  tree?: FamilyTree;
  claims?: DossierClaim[];
  media?: FamilyMedia[];
  periodImages?: ImageCredit[];
  consentNameSearch?: boolean;
  lang?: "he" | "en";
};

export type PhotoRecord = {
  id: string;
  familyId: string;
  originalUrl: string;
  restoredUrl: string | null;
  colorizedUrl: string | null;
  animatedUrl: string | null;
  colorize: boolean;
  status: PhotoStatus;
  error: string | null;
  createdAt: string;
  caption: string | null;
  placeName: string | null;
  preferOriginal: boolean;
  restoreChoice: RestoreChoice;
  motion: PhotoMotion;
  animateAttempts: number;
  audioUrl: string | null;
};

export type AlbumPatch = {
  caption?: string | null;
  placeName?: string | null;
  restoreChoice?: RestoreChoice;
  motion?: PhotoMotion;
  audioUrl?: string | null;
  status?: PhotoStatus;
  error?: string | null;
};

export type PhotoPatch = Partial<
  Pick<PhotoRecord, "restoredUrl" | "colorizedUrl" | "animatedUrl" | "status" | "error">
>;

export type JobRecord = {
  id: string;
  photoId: string | null;
  familyId: string | null;
  step: PipelineStep;
  status: JobStatus;
  payload: JobPayload;
  result: unknown;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export type SaveOriginalInput = {
  photoId: string;
  bytes: Uint8Array;
  contentType: string;
  filename: string;
};

export type CreatePhotoInput = {
  id: string;
  originalUrl: string;
  colorize: boolean;
  familyId?: string;
};

export type EnqueueInput = {
  photoId: string | null;
  familyId: string | null;
  step: PipelineStep;
  payload: JobPayload;
};
