import type { FetchLike } from "@fj/research";
import {
  runEdgeJob,
  type EdgeEnv,
  type EdgeOutcome,
} from "../../../../apps/worker/src/edge-run.ts";
import { edgeJobStore } from "./store.ts";

const ENV_KEYS = [
  "FAL_KEY",
  "EUROPEANA_API_KEY",
  "OPENALEX_API_KEY",
  "SUPABASE_URL",
  "FJ_DISPATCH_SECRET",
  "FAL_RESTORE_MODEL",
  "FAL_COLORIZE_MODEL",
  "FAL_ANIMATE_MODEL",
  "NARRATION_PROVIDER",
  "EDGE_ALLOW_PAID_NARRATION",
  "ELEVENLABS_API_KEY",
  "ELEVENLABS_VOICE_ID",
  "ELEVENLABS_MODEL",
  "FAL_TTS_MODEL",
] as const;

export function readEnv(): EdgeEnv {
  const env: EdgeEnv = {};
  for (const key of ENV_KEYS) {
    const value = Deno.env.get(key);
    if (value !== undefined) env[key] = value;
  }
  return env;
}

const fetchLike: FetchLike = (url, init) => fetch(url, init);

export function runJob(jobId: string): Promise<EdgeOutcome> {
  return runEdgeJob(jobId, { store: edgeJobStore(), fetch: fetchLike, env: readEnv() });
}

export function keepAlive(work: Promise<unknown>): void {
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil(promise: Promise<unknown>): void } })
    .EdgeRuntime;
  if (runtime) runtime.waitUntil(work);
  else void work;
}
