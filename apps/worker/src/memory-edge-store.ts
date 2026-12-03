/**
 * In-memory stand-in for the job transitions in migration 0006.
 * Tests use it so CI does not need Postgres. Keep the rules aligned with that SQL:
 * claim only from queued, complete and save only from running, a second complete no-ops,
 * a successful requeue resets attempt, a failed requeue bumps it.
 */
import type { EnqueueInput, JobPayload, PhotoPatch } from "@fj/db";
import type { EdgeJob, EdgeJobStore } from "./edge-run.ts";

export function createMemoryEdgeStore(): EdgeJobStore & { jobs: EdgeJob[] } {
  const jobs: EdgeJob[] = [];

  function clone(job: EdgeJob): EdgeJob {
    return structuredClone(job);
  }

  return {
    jobs,
    async claim(jobId) {
      const job = jobs.find((item) => item.id === jobId);
      if (!job || job.status !== "queued") return null;
      job.status = "running";
      return clone(job);
    },
    async requeue(jobId, payload, note, attempt) {
      const job = jobs.find((item) => item.id === jobId);
      if (!job || job.status !== "running") return false;
      job.payload = payload;
      job.error = note || null;
      job.status = "queued";
      job.attempt = attempt === "reset" ? 0 : job.attempt + 1;
      return true;
    },
    async savePayload(jobId, payload) {
      const job = jobs.find((item) => item.id === jobId);
      if (!job || job.status !== "running") return false;
      job.payload = payload;
      return true;
    },
    async complete(jobId, result, photoPatch) {
      const job = jobs.find((item) => item.id === jobId);
      if (!job || job.status !== "running") return false;
      job.status = "succeeded";
      job.result = { result, photoPatch };
      return true;
    },
    async fail(jobId, message) {
      const job = jobs.find((item) => item.id === jobId);
      if (!job || job.status !== "running") return false;
      job.status = "failed";
      job.result = message;
      return true;
    },
    async enqueue(input) {
      const active = jobs.some((job) => {
        if (job.status !== "queued" && job.status !== "running") return false;
        if (input.photoId && job.photoId === input.photoId && job.step === input.step) return true;
        return (
          input.step === "build_story" &&
          job.step === "build_story" &&
          job.familyId === input.familyId &&
          input.familyId !== null
        );
      });
      if (active) throw new Error("a job for this step is already active");
      const id = crypto.randomUUID();
      jobs.push(emptyJob(id, input));
      return id;
    },
    async findByFalRequest(requestId) {
      const job = jobs.find((item) => item.payload.falRequestId === requestId);
      return job ? clone(job) : null;
    },
  };
}

function emptyJob(id: string, input: EnqueueInput): EdgeJob {
  return {
    id,
    photoId: input.photoId,
    familyId: input.familyId,
    step: input.step,
    status: "queued",
    payload: input.payload,
    attempt: 0,
    maxAttempts: 3,
    result: null,
    error: null,
  };
}

export function seedJob(
  store: { jobs: EdgeJob[] },
  input: EnqueueInput & { id?: string; attempt?: number; maxAttempts?: number },
): EdgeJob {
  const job = emptyJob(input.id ?? crypto.randomUUID(), input);
  job.attempt = input.attempt ?? 0;
  job.maxAttempts = input.maxAttempts ?? 3;
  store.jobs.push(job);
  return job;
}

export function photoPatchOf(job: EdgeJob): PhotoPatch {
  const stored = job.result as { photoPatch?: PhotoPatch } | null;
  return stored?.photoPatch ?? {};
}

export type { JobPayload };
