import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import type { EnqueueInput, JobPayload, PhotoPatch } from "../../../../packages/db/src/types.ts";
import type { EdgeJob, EdgeJobStore } from "../../../../apps/worker/src/edge-run.ts";

type JobRow = {
  id: string;
  photo_id: string | null;
  family_id: string | null;
  step: EdgeJob["step"];
  status: EdgeJob["status"];
  payload: JobPayload | null;
  result: unknown;
  attempt: number | null;
  max_attempts: number | null;
  error: string | null;
};

function oneRow(data: unknown): JobRow | null {
  if (!data) return null;
  if (Array.isArray(data)) {
    const row = data[0] as JobRow | undefined;
    return row?.id ? row : null;
  }
  const row = data as JobRow;
  return row.id ? row : null;
}

function toJob(row: JobRow): EdgeJob {
  return {
    id: row.id,
    photoId: row.photo_id,
    familyId: row.family_id,
    step: row.step,
    status: row.status,
    payload: row.payload ?? {},
    attempt: row.attempt ?? 0,
    maxAttempts: row.max_attempts ?? 3,
    result: row.result,
    error: row.error,
  };
}

function photoPatchRow(patch: PhotoPatch): Record<string, string | null> {
  const row: Record<string, string | null> = {};
  if (patch.restoredUrl !== undefined) row.restored_url = patch.restoredUrl;
  if (patch.colorizedUrl !== undefined) row.colorized_url = patch.colorizedUrl;
  if (patch.animatedUrl !== undefined) row.animated_url = patch.animatedUrl;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.error !== undefined) row.error = patch.error;
  return row;
}

function rpcError(error: { message: string } | null, action: string): void {
  if (error) throw new Error(`${action}: ${error.message}`);
}

export function edgeJobStore(): EdgeJobStore {
  const url = Deno.env.get("SUPABASE_URL")?.trim();
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return new RpcJobStore(client);
}

class RpcJobStore implements EdgeJobStore {
  constructor(private readonly client: SupabaseClient) {}

  async claim(jobId: string): Promise<EdgeJob | null> {
    const { data, error } = await this.client.rpc("fj_claim_job", { job_id: jobId });
    rpcError(error, "claim job");
    const row = oneRow(data);
    return row ? toJob(row) : null;
  }

  async requeue(
    jobId: string,
    payload: JobPayload,
    note: string,
    attempt: "reset" | "bump",
  ): Promise<boolean> {
    const { data, error } = await this.client.rpc("fj_requeue_job", {
      job_id: jobId,
      next_payload: payload,
      note,
      reset_attempt: attempt === "reset",
    });
    rpcError(error, "requeue job");
    return data === true;
  }

  async savePayload(jobId: string, payload: JobPayload): Promise<boolean> {
    const { data, error } = await this.client.rpc("fj_save_payload", {
      job_id: jobId,
      next_payload: payload,
    });
    rpcError(error, "save payload");
    return data === true;
  }

  async complete(jobId: string, result: unknown, photoPatch: PhotoPatch): Promise<boolean> {
    const { data, error } = await this.client.rpc("fj_complete_job", {
      job_id: jobId,
      job_result: result,
      photo_patch: photoPatchRow(photoPatch),
    });
    rpcError(error, "complete job");
    return data === true;
  }

  async fail(jobId: string, message: string): Promise<boolean> {
    const { data, error } = await this.client.rpc("fj_fail_job", {
      job_id: jobId,
      message,
    });
    rpcError(error, "fail job");
    return data === true;
  }

  async enqueue(input: EnqueueInput): Promise<string> {
    const inserted = await this.client
      .from("jobs")
      .insert({
        photo_id: input.photoId,
        family_id: input.familyId,
        step: input.step,
        status: "queued",
        payload: input.payload,
      })
      .select("id")
      .single();
    if (inserted.error?.code === "23505") {
      throw new Error("a job for this step is already active");
    }
    rpcError(inserted.error, "enqueue job");
    return (inserted.data as { id: string }).id;
  }

  async findByFalRequest(requestId: string): Promise<EdgeJob | null> {
    const { data, error } = await this.client.rpc("fj_job_by_fal_request", {
      request_id: requestId,
    });
    rpcError(error, "read fal job");
    const row = oneRow(data);
    return row ? toJob(row) : null;
  }
}
