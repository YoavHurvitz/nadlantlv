export const PHOTO_STEPS = ["restore", "colorize", "animate"] as const;
export type PhotoStep = (typeof PHOTO_STEPS)[number];

export const PIPELINE_STEPS = [...PHOTO_STEPS, "assemble", "build_story"] as const;
export type PipelineStep = (typeof PIPELINE_STEPS)[number];

export function stepsForPhoto(colorize: boolean): PhotoStep[] {
  return colorize ? ["restore", "colorize", "animate"] : ["restore", "animate"];
}

export function nextPhotoStep(current: PipelineStep, colorize: boolean): PhotoStep | null {
  const steps = stepsForPhoto(colorize);
  const index = steps.indexOf(current as PhotoStep);
  if (index === -1) return null;
  return steps[index + 1] ?? null;
}
