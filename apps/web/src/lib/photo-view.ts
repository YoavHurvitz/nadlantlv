import type { JobStatus, PhotoRecord, PhotoStatus, PipelineStep } from "@fj/db";

export type PhotoJobView = {
  id: string;
  step: PipelineStep;
  status: JobStatus;
  error: string | null;
};

export type PhotoView = PhotoRecord & {
  jobs?: PhotoJobView[];
};

export function restoredStill(photo: PhotoView, useOriginal: boolean): string {
  if (useOriginal) return photo.originalUrl;
  return photo.colorizedUrl || photo.restoredUrl || photo.originalUrl;
}

export function isVideo(url: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}
export type { PhotoStatus };
