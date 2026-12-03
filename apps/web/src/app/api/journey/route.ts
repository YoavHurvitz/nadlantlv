import {
  createJobStore,
  journeyFormToRows,
  mintViewToken,
  parseJourneyForm,
  saveResearchAnswers,
  storyFromJourney,
} from "@fj/db";
import {
  coerceFamilyTree,
  previewFamilyTree,
  validateFamilyTree,
  type FamilyTree,
} from "@fj/research";

import { isUuid } from "@/lib/album-server";
import { writeViewToken } from "@/lib/view-cookie";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    familyId?: unknown;
    tree?: unknown;
  } | null;
  const parsed = parseJourneyForm(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.errors[0] ?? "invalid" }, { status: 400 });
  }

  const uploaded = uploadedTree(body);
  if (uploaded && !uploaded.ok) {
    return Response.json({ error: "tree", issues: uploaded.issues }, { status: 422 });
  }

  const requested =
    typeof body?.familyId === "string" && isUuid(body.familyId) ? body.familyId : undefined;
  try {
    const store = createJobStore();
    const existing = requested ? await store.getFamilyAccess(requested) : null;
    const familyId = existing ? requested! : await store.createFamily("Family Journey");
    const { token, hash } = mintViewToken();
    await store.setFamilyViewToken(familyId, hash);
    const options = { answerSalt: familyId, now: new Date().toISOString() };
    const tree = storyFromJourney(
      parsed.value,
      uploaded && uploaded.ok ? uploaded.tree : null,
      options,
    );
    if (!validateFamilyTree(tree).ok) {
      return Response.json({ error: "tree" }, { status: 422 });
    }
    if (tree.answers?.length) await saveResearchAnswers(familyId, tree.answers);
    const rows = journeyFormToRows(
      familyId,
      parsed.value,
      uploaded && uploaded.ok ? uploaded.tree : null,
      options,
    );
    await store.saveIntake(familyId, rows);
    const jobId = await store.enqueue({
      photoId: null,
      familyId,
      step: "build_story",
      payload: {
        tree,
        consentNameSearch: parsed.value.consentNameSearch,
        lang: parsed.value.preferredLang === "en" ? "en" : "he",
      },
    });
    await writeViewToken(familyId, token);
    return Response.json({
      familyId,
      jobId,
      queued: true,
      unplaced: rows.unplaced,
      stops: rows.journeyStops.map((stop) => ({
        place: stop.place_name,
        year: stop.year,
        note: stop.note,
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "enqueue failed";
    const status = /already active|duplicate|23505/i.test(message) ? 409 : 500;
    return Response.json({ error: message }, { status });
  }
}

function uploadedTree(
  body: { tree?: unknown } | null,
): { ok: true; tree: FamilyTree } | { ok: false; issues: string[] } | null {
  if (!body || body.tree == null) return null;
  const coerced = coerceFamilyTree(body.tree);
  if (!coerced.ok) return { ok: false, issues: coerced.issues.map((issue) => issue.code) };
  const preview = previewFamilyTree(coerced.tree, { format: "familytree.json" });
  if (!preview.ok) return { ok: false, issues: preview.issues.map((issue) => issue.code) };
  return { ok: true, tree: coerced.tree };
}
