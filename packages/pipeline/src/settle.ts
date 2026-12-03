import { nextPhotoStep, type PhotoStep } from "./steps.ts";

export type StepResultPatch = {
  restoredUrl?: string;
  colorizedUrl?: string;
  animatedUrl?: string;
  status: "processing" | "ready";
};

/** Restoration (and optional color) finishes as a still. Animation is enqueued by the album screen. */
export function patchAfterStep(step: PhotoStep, url: string, colorize: boolean): StepResultPatch {
  if (step === "restore") {
    return { restoredUrl: url, status: colorize ? "processing" : "ready" };
  }
  if (step === "colorize") return { colorizedUrl: url, status: "ready" };
  return { animatedUrl: url, status: "ready" };
}

export function followUpStep(step: PhotoStep, colorize: boolean): PhotoStep | null {
  const next = nextPhotoStep(step, colorize);
  if (!next || next === "animate") return null;
  return next;
}
