/**
 * A clip or still the existing photo pipeline has already made.
 * The film places these on the story timeline next to map segments and Commons images.
 * This package does not call the restore, colorize, or animate models.
 */
export type PipelineStage = "restored" | "colorized" | "animated";

export type FamilyMedia = {
  id: string;
  familyId: string;
  personExternalId?: string;
  /** Match a journey stop when the clip is of a place rather than one person. */
  stopPlace?: string;
  stage: PipelineStage;
  src: string;
  caption?: { he?: string; en?: string };
  /** Shown on screen. Family uploads are not Commons files. */
  credit: string;
};

const STAGE_ORDER: Record<PipelineStage, number> = { restored: 0, colorized: 1, animated: 2 };

export function orderFamilyMedia(media: FamilyMedia[]): FamilyMedia[] {
  return [...media].sort(
    (a, b) => STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || a.id.localeCompare(b.id),
  );
}
