import {
  createJobStore,
  emptyReportPrefs,
  mapFamilyTree,
  viewTokenMatches,
  type JobRecord,
  type JobStore,
  type ReportPrefs,
} from "@fj/db";
import type { Storyboard } from "@fj/film/api";
import {
  researchTargets,
  type FamilyTree,
  type ResearchDossier,
  type TargetPass,
} from "@fj/research";

import { advanceFamilyStory } from "./advance-story";
import { assembleFamilyView } from "./family-atlas";
import type { FamilyView } from "./family-types";

export async function loadFamilyView(
  familyId: string,
  token: string | null,
): Promise<FamilyView | null> {
  const store = createJobStore();
  if (!(await allowed(store, familyId, token))) return null;
  return readFamilyView(store, familyId);
}

export async function tickFamilyView(
  familyId: string,
  token: string | null,
): Promise<FamilyView | null> {
  const store = createJobStore();
  if (!(await allowed(store, familyId, token))) return null;
  if (store.kind === "file") await advanceFamilyStory(store, familyId);
  const view = await readFamilyView(store, familyId);
  const job = await latestStory(store, familyId);
  if (store.kind === "supabase" && job?.status === "queued") await pokeStory(job.id);
  return view;
}

export async function saveClaimPref(
  familyId: string,
  token: string | null,
  claimId: string,
  patch: { includeInFilm?: boolean; correction?: string },
): Promise<FamilyView | null> {
  if (!/^[\w:.-]{1,80}$/.test(claimId)) return null;
  const store = createJobStore();
  if (!(await allowed(store, familyId, token))) return null;
  const prefs = await store.getReportPrefs(familyId);
  const next: ReportPrefs = {
    include: { ...prefs.include },
    corrections: { ...prefs.corrections },
  };
  if (typeof patch.includeInFilm === "boolean") next.include[claimId] = patch.includeInFilm;
  if (typeof patch.correction === "string") {
    const clean = patch.correction.replace(/\s+/g, " ").trim().slice(0, 500);
    if (clean) next.corrections[claimId] = clean;
    else delete next.corrections[claimId];
  }
  await store.setReportPrefs(familyId, next);
  return readFamilyView(store, familyId);
}

export async function retryFamilyStory(
  familyId: string,
  token: string | null,
): Promise<FamilyView | null> {
  const store = createJobStore();
  if (!(await allowed(store, familyId, token))) return null;
  const job = await latestStory(store, familyId);
  if (job?.status === "failed") {
    await store.updateJob(job.id, { status: "queued", payload: job.payload, error: null });
  }
  return tickFamilyView(familyId, token);
}

async function allowed(store: JobStore, familyId: string, token: string | null): Promise<boolean> {
  if (!token) return false;
  const access = await store.getFamilyAccess(familyId);
  if (!access?.viewTokenHash) return false;
  return viewTokenMatches(token, access.viewTokenHash);
}

async function readFamilyView(store: JobStore, familyId: string): Promise<FamilyView> {
  const [intake, jobs, prefs] = await Promise.all([
    store.getIntake(familyId),
    store.listFamilyJobs(familyId),
    store.getReportPrefs(familyId).catch(() => emptyReportPrefs()),
  ]);
  const job = jobs
    .filter((item) => item.step === "build_story")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const tree = asTree(job?.payload.tree);
  const passes = asPasses(job?.payload.passes);
  const stored = job?.status === "succeeded" ? storedResearch(job.result) : null;
  const readyTree = tree ?? treeFromIntake(intake);
  const targets = researchTargets(readyTree);
  const index = job?.payload.researchIndex ?? passes.length;
  const done =
    job?.status === "succeeded" ? targets.length : Math.min(Math.max(index, 0), targets.length);
  const rows = mapFamilyTree(familyId, readyTree);
  const stops = intake.journeyStops.length ? intake.journeyStops : rows.journeyStops;
  return assembleFamilyView({
    familyId,
    tree: readyTree,
    stops,
    status: job?.status ?? "queued",
    passes,
    dossier: stored?.dossier ?? null,
    storyboard: stored?.storyboard ?? null,
    consultedAt: (job?.finishedAt ?? job?.startedAt ?? new Date().toISOString()).slice(0, 10),
    prefs,
    progress: {
      done,
      total: targets.length,
      place: done >= targets.length ? null : (targets[done]?.place ?? null),
    },
    storyLang: job?.payload.lang === "en" ? "en" : "he",
  });
}

async function latestStory(store: JobStore, familyId: string): Promise<JobRecord | null> {
  const jobs = await store.listFamilyJobs(familyId);
  return (
    jobs
      .filter((item) => item.step === "build_story")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  );
}

function asTree(value: unknown): FamilyTree | null {
  if (!value || typeof value !== "object") return null;
  const tree = value as FamilyTree;
  if (!Array.isArray(tree.people) || typeof tree.subject !== "string") return null;
  return tree;
}

function asPasses(value: unknown): TargetPass[] {
  return Array.isArray(value) ? (value as TargetPass[]) : [];
}

function storedResearch(result: unknown): {
  dossier: ResearchDossier | null;
  storyboard: Storyboard | null;
} {
  if (!result || typeof result !== "object") return { dossier: null, storyboard: null };
  const record = result as { dossier?: ResearchDossier; storyboard?: Storyboard };
  const dossier = record.dossier && Array.isArray(record.dossier.claims) ? record.dossier : null;
  const storyboard =
    record.storyboard && Array.isArray(record.storyboard.scenes) ? record.storyboard : null;
  return { dossier, storyboard };
}

function treeFromIntake(intake: {
  people: { name: string; birth_year: number | null }[];
  journeyStops: { place_name: string; year: number | null; sort_order: number }[];
}): FamilyTree {
  const stops = [...intake.journeyStops].sort((a, b) => a.sort_order - b.sort_order);
  const name = intake.people[0]?.name ?? "";
  const [given, ...rest] = name.split(" ");
  return {
    subject: "p0",
    source: { type: "user journey form", file: null, imported: null },
    people: [
      {
        id: "p0",
        given: given || name || null,
        surname: rest.join(" ") || null,
        sex: null,
        birth: {
          date: stops[0]?.year ? String(stops[0].year) : null,
          place: stops[0]?.place_name ?? null,
        },
        living: true,
        residences: stops.slice(1).map((stop) => ({
          type: "residence",
          place: stop.place_name,
          date: stop.year ? String(stop.year) : null,
        })),
        notes: null,
      },
    ],
    events: [],
    oral_history: [],
    review: [],
  };
}

async function pokeStory(jobId: string): Promise<void> {
  const secret = process.env.FJ_DISPATCH_SECRET?.trim();
  const base = process.env.SUPABASE_URL?.trim();
  if (!secret || !base) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    await fetch(`${base.replace(/\/$/, "")}/functions/v1/process-job`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-fj-dispatch": secret },
      body: JSON.stringify({ job_id: jobId }),
      signal: controller.signal,
    });
  } catch {
    // The database trigger is the other dispatcher.
  } finally {
    clearTimeout(timer);
  }
}
