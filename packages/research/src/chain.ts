/**
 * Cursor for a build_story job that runs one place per invocation.
 * Adapted from family-migration-story scripts/research (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 */
import type { TargetPass } from "./target-pass.ts";

export type ResearchPhase = "target" | "assemble";

/** A successful chunk resets the failure count. A failed chunk spends one try. */
export function failureDecision(attempt: number, maxAttempts: number): "retry" | "fail" {
  const cap = Number.isFinite(maxAttempts) && maxAttempts >= 1 ? maxAttempts : 1;
  const used = Number.isFinite(attempt) && attempt > 0 ? attempt : 0;
  return used + 1 >= cap ? "fail" : "retry";
}

/** Replace the pass at this index so a retry does not append a second copy. */
export function recordPass(passes: TargetPass[], index: number, pass: TargetPass): TargetPass[] {
  const next = passes.slice();
  next[index] = pass;
  return next;
}
