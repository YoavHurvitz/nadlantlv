/**
 * One chunk of a queued job, for Supabase Edge Functions.
 * The local worker in run.ts still drains a whole build_story in one process.
 *
 * Place-and-year research is adapted from family-migration-story (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 * A person's name is never added to a query.
 */
import { mapFamilyTree } from "@fj/db/map";
import type { EnqueueInput, JobPayload, PhotoPatch } from "../../../packages/db/src/types.ts";
import { buildStoryPackage, narrateStoryboard } from "@fj/film/api";
import { buildStoryboard } from "@fj/film/plan";
import { followUpStep, patchAfterStep } from "../../../packages/pipeline/src/settle.ts";
import type { PhotoStep } from "../../../packages/pipeline/src/steps.ts";
import {
  assertPlaceYearQuery,
  claimsForStory,
  collectPersonNames,
  createNarrationProvider,
  dossierFromPasses,
  failureDecision,
  recordPass,
  researchTarget,
  researchTargets,
  validateFamilyTree,
  type FetchLike,
  type ResearchPhase,
  type TargetPass,
} from "@fj/research";

export type EdgeJobStatus = "queued" | "running" | "succeeded" | "failed";

export type EdgeJob = {
  id: string;
  photoId: string | null;
  familyId: string | null;
  step: EnqueueInput["step"];
  status: EdgeJobStatus;
  payload: JobPayload;
  attempt: number;
  maxAttempts: number;
  result: unknown;
  error: string | null;
};

export interface EdgeJobStore {
  claim(jobId: string): Promise<EdgeJob | null>;
  requeue(
    jobId: string,
    payload: JobPayload,
    note: string,
    attempt: "reset" | "bump",
  ): Promise<boolean>;
  savePayload(jobId: string, payload: JobPayload): Promise<boolean>;
  complete(jobId: string, result: unknown, photoPatch: PhotoPatch): Promise<boolean>;
  fail(jobId: string, message: string): Promise<boolean>;
  enqueue(input: EnqueueInput): Promise<string>;
  findByFalRequest(requestId: string): Promise<EdgeJob | null>;
}

export type EdgeEnv = {
  FAL_KEY?: string;
  EUROPEANA_API_KEY?: string;
  OPENALEX_API_KEY?: string;
  SUPABASE_URL?: string;
  FJ_DISPATCH_SECRET?: string;
  FAL_RESTORE_MODEL?: string;
  FAL_COLORIZE_MODEL?: string;
  FAL_ANIMATE_MODEL?: string;
  NARRATION_PROVIDER?: string;
  EDGE_ALLOW_PAID_NARRATION?: string;
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_VOICE_ID?: string;
  ELEVENLABS_MODEL?: string;
  FAL_TTS_MODEL?: string;
};

export type EdgeOutcome =
  | { status: "skipped" }
  | { status: "requeued" }
  | { status: "waiting"; requestId: string }
  | { status: "succeeded" }
  | { status: "failed"; message: string };

const MODELS = {
  restore: "fal-ai/image-apps-v2/photo-restoration",
  colorize: "fal-ai/ddcolor",
  animate: "fal-ai/wan/v2.7/image-to-video",
} as const;

export async function runEdgeJob(
  jobId: string,
  deps: { store: EdgeJobStore; fetch: FetchLike; env: EdgeEnv },
): Promise<EdgeOutcome> {
  const job = await deps.store.claim(jobId);
  if (!job) return { status: "skipped" };
  try {
    if (job.step === "build_story") return await runStoryChunk(job, deps);
    if (job.step === "assemble") return await runAssemble(job, deps.store);
    if (job.step === "restore" || job.step === "colorize" || job.step === "animate") {
      return await submitFal(job, job.step, deps);
    }
    return await fail(deps.store, job, `Unknown step ${job.step}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "job failed";
    if (/without consent/i.test(message)) return fail(deps.store, job, message);
    if (failureDecision(job.attempt, job.maxAttempts) === "fail") {
      return fail(deps.store, job, message);
    }
    const requeued = await deps.store.requeue(job.id, job.payload, message, "bump");
    if (!requeued) return { status: "skipped" };
    return { status: "requeued" };
  }
}

export async function applyFalWebhook(
  body: unknown,
  deps: { store: EdgeJobStore },
): Promise<EdgeOutcome> {
  const parsed = falBody(body);
  if (!parsed.requestId) return { status: "failed", message: "missing request_id" };
  const job = await deps.store.findByFalRequest(parsed.requestId);
  if (!job) return { status: "skipped" };
  if (job.status === "succeeded") return { status: "skipped" };
  if (job.status === "failed") return { status: "skipped" };
  if (job.status !== "running") return { status: "skipped" };
  if (!parsed.ok || !parsed.url) {
    return fail(deps.store, job, parsed.error || "fal returned no media URL");
  }
  if (job.step !== "restore" && job.step !== "colorize" && job.step !== "animate") {
    return fail(deps.store, job, `fal webhook for ${job.step}`);
  }
  const colorize = job.payload.colorize === true;
  const completed = await deps.store.complete(
    job.id,
    { url: parsed.url, falRequestId: parsed.requestId },
    patchAfterStep(job.step, parsed.url, colorize),
  );
  if (!completed) return { status: "skipped" };
  const next = followUpStep(job.step, colorize);
  if (next) {
    await deps.store.enqueue({
      photoId: job.photoId,
      familyId: job.familyId,
      step: next,
      payload: { imageUrl: parsed.url, colorize },
    });
  }
  return { status: "succeeded" };
}

async function runStoryChunk(
  job: EdgeJob,
  deps: { store: EdgeJobStore; fetch: FetchLike; env: EdgeEnv },
): Promise<EdgeOutcome> {
  if (!job.familyId) return fail(deps.store, job, "build_story needs a family id");
  if (!job.payload.tree) return fail(deps.store, job, "build_story needs familytree.json");
  const validation = validateFamilyTree(job.payload.tree);
  if (!validation.ok) {
    return fail(deps.store, job, `familytree.json is not usable: ${validation.errors.join("; ")}`);
  }
  const targets = researchTargets(job.payload.tree);
  const phase: ResearchPhase = job.payload.researchPhase ?? "target";
  const index = job.payload.researchIndex ?? 0;
  if (phase === "assemble" || index >= targets.length) {
    return assembleStory(job, deps);
  }
  const names = collectPersonNames(job.payload.tree);
  const pass = await researchTarget({
    target: targets[index]!,
    names,
    consentNameSearch: job.payload.consentNameSearch === true,
    fetch: deps.fetch,
    env: {
      EUROPEANA_API_KEY: deps.env.EUROPEANA_API_KEY,
      OPENALEX_API_KEY: deps.env.OPENALEX_API_KEY,
    },
  });
  const passes = recordPass(job.payload.passes ?? [], index, pass);
  const nextIndex = index + 1;
  const nextPhase: ResearchPhase = nextIndex >= targets.length ? "assemble" : "target";
  const requeued = await deps.store.requeue(
    job.id,
    { ...job.payload, researchIndex: nextIndex, researchPhase: nextPhase, passes },
    "",
    "reset",
  );
  if (!requeued) return { status: "skipped" };
  return { status: "requeued" };
}

async function assembleStory(
  job: EdgeJob,
  deps: { store: EdgeJobStore; fetch: FetchLike; env: EdgeEnv },
): Promise<EdgeOutcome> {
  if (!job.familyId || !job.payload.tree) {
    return fail(deps.store, job, "build_story needs a family id and a tree");
  }
  const passes = (job.payload.passes ?? []) as TargetPass[];
  const dossier = dossierFromPasses(job.payload.tree, passes);
  const names = collectPersonNames(job.payload.tree);
  for (const query of dossier.queries) {
    assertPlaceYearQuery(query, names, job.payload.consentNameSearch === true);
  }
  const { outline, storyboard, warnings, files } = buildStoryPackage({
    tree: job.payload.tree,
    claims: [...(job.payload.claims ?? []), ...claimsForStory(dossier.claims)],
    world: dossier.world,
    media: job.payload.media,
    periodImages: [...(job.payload.periodImages ?? []), ...dossier.images],
  });
  const allowPaid = deps.env.EDGE_ALLOW_PAID_NARRATION === "1";
  const provider = createNarrationProvider(
    {
      ...(deps.env as NodeJS.ProcessEnv),
      NARRATION_PROVIDER: allowPaid ? (deps.env.NARRATION_PROVIDER ?? "stub") : "stub",
    },
    { fetch: deps.fetch },
  );
  const lang = job.payload.lang ?? "he";
  const timeline = await narrateStoryboard(storyboard, provider, lang);
  const completed = await deps.store.complete(
    job.id,
    {
      job: "build_story",
      familyId: job.familyId,
      lang,
      outline,
      storyboard,
      files,
      timeline,
      rows: mapFamilyTree(job.familyId, job.payload.tree),
      researchQueries: dossier.queries,
      dossier,
      warnings: [...dossier.warnings, ...warnings],
      narrationProvider: provider.id,
    },
    {},
  );
  if (!completed) return { status: "skipped" };
  return { status: "succeeded" };
}

async function runAssemble(job: EdgeJob, store: EdgeJobStore): Promise<EdgeOutcome> {
  const storyboard = buildStoryboard({
    title: job.payload.title ?? "Family Journey",
    clips: job.payload.clips ?? [],
    route: job.payload.route ?? [],
  });
  const completed = await store.complete(job.id, storyboard, {});
  if (!completed) return { status: "skipped" };
  return { status: "succeeded" };
}

async function submitFal(
  job: EdgeJob,
  step: PhotoStep,
  deps: { store: EdgeJobStore; fetch: FetchLike; env: EdgeEnv },
): Promise<EdgeOutcome> {
  if (job.payload.falRequestId) {
    const saved = await deps.store.savePayload(job.id, job.payload);
    if (!saved) return { status: "skipped" };
    return { status: "waiting", requestId: job.payload.falRequestId };
  }
  const imageUrl = job.payload.imageUrl;
  if (!imageUrl) return fail(deps.store, job, "Job is missing imageUrl");
  const key = deps.env.FAL_KEY?.trim();
  if (!key) return fail(deps.store, job, "FAL_KEY is not set");
  const webhook = falWebhookUrl(deps.env);
  if (!webhook) {
    return fail(
      deps.store,
      job,
      "FJ_DISPATCH_SECRET and SUPABASE_URL are required for the fal webhook",
    );
  }
  const model = falModel(step, deps.env);
  const response = await deps.fetch(
    `https://queue.fal.run/${model}?fal_webhook=${encodeURIComponent(webhook)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Key ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ image_url: imageUrl }),
    },
  );
  if (!response.ok) {
    const detail = response.text ? (await response.text()).slice(0, 300) : "";
    throw new Error(`fal queue ${model} failed (${response.status}) ${detail}`);
  }
  const body = (await response.json()) as { request_id?: string };
  if (!body.request_id) throw new Error(`fal queue ${model} returned no request_id`);
  const payload = { ...job.payload, falRequestId: body.request_id, falModel: model };
  const saved = await deps.store.savePayload(job.id, payload);
  if (!saved) return { status: "skipped" };
  return { status: "waiting", requestId: body.request_id };
}

function falModel(step: PhotoStep, env: EdgeEnv): string {
  if (step === "restore") return env.FAL_RESTORE_MODEL?.trim() || MODELS.restore;
  if (step === "colorize") return env.FAL_COLORIZE_MODEL?.trim() || MODELS.colorize;
  return env.FAL_ANIMATE_MODEL?.trim() || MODELS.animate;
}

export function falWebhookUrl(env: EdgeEnv): string | null {
  const secret = env.FJ_DISPATCH_SECRET?.trim();
  const base = env.SUPABASE_URL?.trim().replace(/\/$/, "");
  if (!secret || !base) return null;
  const url = new URL(`${base}/functions/v1/fal-webhook`);
  url.searchParams.set("token", secret);
  return url.toString();
}

async function fail(store: EdgeJobStore, job: EdgeJob, message: string): Promise<EdgeOutcome> {
  await store.fail(job.id, message);
  return { status: "failed", message };
}

function falBody(body: unknown): {
  requestId: string;
  ok: boolean;
  url: string | null;
  error: string;
} {
  const record = (body ?? {}) as {
    request_id?: string;
    status?: string;
    error?: string;
    payload?: {
      image?: { url?: string };
      images?: { url?: string }[];
      video?: { url?: string };
      detail?: string;
    };
    payload_error?: string;
  };
  const url =
    record.payload?.video?.url ??
    record.payload?.image?.url ??
    record.payload?.images?.[0]?.url ??
    null;
  const status = (record.status ?? "").toUpperCase();
  const ok = status === "OK" || (status === "" && Boolean(url));
  return {
    requestId: record.request_id?.trim() ?? "",
    ok,
    url,
    error: record.error || record.payload_error || record.payload?.detail || "",
  };
}
