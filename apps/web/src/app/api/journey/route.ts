import {
  createJobStore,
  journeyFormToFamilyTree,
  journeyFormToRows,
  mintViewToken,
  parseJourneyForm,
  saveResearchAnswers,
} from "@fj/db";

import { isUuid } from "@/lib/album-server";
import { writeViewToken } from "@/lib/view-cookie";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { familyId?: unknown } | null;
  const parsed = parseJourneyForm(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.errors[0] ?? "invalid" }, { status: 400 });
  }

  const requested =
    typeof body?.familyId === "string" && isUuid(body.familyId) ? body.familyId : undefined;
  try {
    const store = createJobStore();
    const existing = requested ? await store.getFamilyAccess(requested) : null;
    const familyId = existing ? requested! : await store.createFamily("Family Journey");
    const { token, hash } = mintViewToken();
    await store.setFamilyViewToken(familyId, hash);
    const tree = journeyFormToFamilyTree(parsed.value);
    if (tree.answers?.length) await saveResearchAnswers(familyId, tree.answers);
    const rows = journeyFormToRows(familyId, parsed.value);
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
