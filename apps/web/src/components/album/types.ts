export type AlbumPhoto = {
  id: string;
  familyId: string;
  originalUrl: string;
  restoredUrl: string | null;
  colorizedUrl: string | null;
  animatedUrl: string | null;
  colorize: boolean;
  status: "uploaded" | "queued" | "processing" | "ready" | "failed";
  error: string | null;
  caption: string | null;
  placeName: string | null;
  preferOriginal: boolean;
  restoreChoice: "pending" | "keep" | "original";
  motion: "pending" | "still" | "approved";
  animateAttempts: number;
  audioUrl: string | null;
};

export type AlbumMarks = {
  upload: string;
  processing: string;
  success: string;
  error: string;
  frame: string;
  suitcase: string;
  mic: string;
};

export type AlbumStep = "upload" | "restore" | "place" | "animate";

export function treatedUrl(photo: AlbumPhoto): string | null {
  if (photo.colorize) return photo.colorizedUrl;
  return photo.restoredUrl;
}

export function displayUrl(photo: AlbumPhoto): string {
  if (photo.restoreChoice === "original" || photo.preferOriginal) return photo.originalUrl;
  return photo.colorizedUrl ?? photo.restoredUrl ?? photo.originalUrl;
}

export function isVideo(url: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}
