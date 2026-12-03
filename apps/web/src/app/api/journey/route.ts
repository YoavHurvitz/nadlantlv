import {
  createJobStore,
  journeyFormToFamilyTree,
  journeyFormToRows,
  parseJourneyForm,
} from "@fj/db";

import { isUuid } from "@/lib/album-server";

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
    const familyId = requested ?? (await store.createFamily("Family Journey"));
    const tree = journeyFormToFamilyTree(parsed.value);
    const jobId = await store.enqueue({
      photoId: null,
      familyId,
      step: "build_story",
      payload: {
        tree,
        consentNameSearch: parsed.value.consentNameSearch,
        lang: parsed.value.preferredLang,
      },
    });
    const rows = journeyFormToRows(familyId, parsed.value);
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
