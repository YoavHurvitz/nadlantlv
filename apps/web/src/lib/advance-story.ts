import { mapFamilyTree, type JobPayload, type JobStore } from "@fj/db";
import { buildStoryPackage } from "@fj/film/api";
import {
  collectPersonNames,
  dossierFromPasses,
  recordPass,
  researchTarget,
  researchTargets,
  samePlace,
  type FamilyTree,
  type FetchLike,
  type TargetPass,
} from "@fj/research";

const inflight = new Map<string, Promise<void>>();

/** One place, or the final assembly, for the local file queue. Production uses process-job. */
export function advanceFamilyStory(store: JobStore, familyId: string): Promise<void> {
  if (store.kind !== "file") return Promise.resolve();
  const existing = inflight.get(familyId);
  if (existing) return existing;
  const run = step(store, familyId).finally(() => {
    inflight.delete(familyId);
  });
  inflight.set(familyId, run);
  return run;
}

async function step(store: JobStore, familyId: string): Promise<void> {
  const job = await store.claimStoryJob(familyId);
  if (!job?.familyId || !job.payload.tree) return;
  const tree = job.payload.tree;
  const payload = job.payload;
  try {
    const targets = researchTargets(tree);
    const index = payload.researchIndex ?? 0;
    if (payload.researchPhase === "assemble" || index >= targets.length) {
      await assemble(store, job.id, familyId, tree, payload);
      return;
    }
    const pass = await researchTarget({
      target: targets[index]!,
      names: collectPersonNames(tree),
      consentNameSearch: payload.consentNameSearch === true,
      fetch: fetchWithTimeout(),
      env: {
        EUROPEANA_API_KEY: process.env.EUROPEANA_API_KEY,
        OPENALEX_API_KEY: process.env.OPENALEX_API_KEY,
      },
    });
    const passes = recordPass((payload.passes ?? []) as TargetPass[], index, pass);
    const nextIndex = index + 1;
    await store.saveIntake(
      familyId,
      mapFamilyTree(familyId, tree, (place) => coordsFor(passes, place)),
    );
    await store.updateJob(job.id, {
      status: "queued",
      error: null,
      payload: {
        ...payload,
        passes,
        researchIndex: nextIndex,
        researchPhase: nextIndex >= targets.length ? "assemble" : "target",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 300) : "research failed";
    const tries = Number((payload as { storyTries?: number }).storyTries ?? 0) + 1;
    await store.updateJob(job.id, {
      status: tries >= 3 ? "failed" : "queued",
      error: message,
      payload: { ...payload, storyTries: tries } as JobPayload,
    });
  }
}

async function assemble(
  store: JobStore,
  jobId: string,
  familyId: string,
  tree: FamilyTree,
  payload: JobPayload,
): Promise<void> {
  const passes = (payload.passes ?? []) as TargetPass[];
  const dossier = dossierFromPasses(tree, passes);
  const packed = buildStoryPackage({
    tree,
    claims: dossier.claims,
    world: dossier.world,
    periodImages: dossier.images,
  });
  await store.saveIntake(
    familyId,
    mapFamilyTree(familyId, tree, (place) => coordsFor(passes, place)),
  );
  await store.updateJob(jobId, {
    status: "succeeded",
    error: null,
    payload,
    result: {
      job: "build_story",
      familyId,
      lang: payload.lang ?? "he",
      dossier,
      storyboard: packed.storyboard,
      outline: packed.outline,
      warnings: packed.warnings,
    },
  });
}

function coordsFor(passes: TargetPass[], place: string): { lat: number; lng: number } | null {
  const pass = passes.find((item) => samePlace(item.place, place));
  const coords = pass?.placeRow.coords;
  if (!coords) return null;
  return { lng: coords[0], lat: coords[1] };
}

function fetchWithTimeout(): FetchLike {
  return async (url, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
}
