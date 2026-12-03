import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import type { FetchLike } from "@fj/research";
import { runEdgeJob, type EdgeEnv, type EdgeOutcome } from "../../../apps/worker/src/edge-run.ts";
import { createSecretCache, type SecretLookup } from "./secrets.ts";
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

const VAULT_KEYS = ["FAL_KEY", "FJ_DISPATCH_SECRET", "EUROPEANA_API_KEY"] as const;

export function secretLookup(): SecretLookup {
  const url = Deno.env.get("SUPABASE_URL")?.trim() ?? "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() ?? "";
  const client =
    url && key
      ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      : null;
  return createSecretCache({
    env: (name) => Deno.env.get(name),
    vault: async (vaultName) => {
      if (!client) return "";
      const { data, error } = await client.rpc("fj_get_secret", { name: vaultName });
      if (error) throw new Error(`fj_get_secret: ${error.message}`);
      return typeof data === "string" ? data : "";
    },
  });
}

export async function readEnv(lookup: SecretLookup): Promise<EdgeEnv> {
  const env: EdgeEnv = {};
  for (const key of ENV_KEYS) {
    const value = Deno.env.get(key);
    if (value !== undefined) env[key] = value;
  }
  for (const key of VAULT_KEYS) {
    const value = (await lookup(key)).trim();
    if (value) env[key] = value;
  }
  return env;
}

const fetchLike: FetchLike = (url, init) => fetch(url, init);

export async function runJob(jobId: string, lookup: SecretLookup): Promise<EdgeOutcome> {
  const env = await readEnv(lookup);
  return runEdgeJob(jobId, { store: edgeJobStore(), fetch: fetchLike, env });
}

export function keepAlive(work: Promise<unknown>): void {
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil(promise: Promise<unknown>): void } })
    .EdgeRuntime;
  if (runtime) runtime.waitUntil(work);
  else void work;
}
