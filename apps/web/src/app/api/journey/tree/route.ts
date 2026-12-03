import {
  createJobStore,
  mapFamilyTree,
  mintViewToken,
  saveResearchAnswers,
  type JobStore,
} from "@fj/db";
import {
  failedPreview,
  readFamilyRecord,
  treeIsReadyToKeep,
  TreeImportError,
  type QuestionLang,
  type TreePreview,
} from "@fj/research";

import { isUuid } from "@/lib/album-server";
import { writeViewToken } from "@/lib/view-cookie";

export const dynamic = "force-dynamic";

/**
 * Screen 2.25. Preview never writes. Confirm writes people and journey_stops.
 * This route does not call an external search. Names stay on the family record.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    text?: unknown;
    filename?: unknown;
    confirm?: unknown;
    familyId?: unknown;
    lang?: unknown;
    given?: unknown;
    surname?: unknown;
  } | null;
  const text = typeof body?.text === "string" ? body.text : "";
  const lang: QuestionLang = body?.lang === "en" || body?.lang === "ru" ? body.lang : "he";
  const confirm = body?.confirm === true;
  const given = typeof body?.given === "string" ? body.given : "";
  const surname = typeof body?.surname === "string" ? body.surname : "";
  const filename =
    typeof body?.filename === "string"
      ? body.filename.split(/[\\/]/).pop()?.slice(0, 180)
      : undefined;

  let read: ReturnType<typeof readFamilyRecord>;
  try {
    read = readFamilyRecord(text, {
      file: filename,
      lang,
      given,
      surname,
      answerSalt: "preview",
    });
  } catch (error) {
    const code = error instanceof TreeImportError ? error.code : "unreadable";
    const preview = failedPreview(code);
    return Response.json(
      { preview: forScreen(preview), written: false },
      { status: confirm ? 422 : 200 },
    );
  }

  const preview = forScreen(read.preview);
  if (!confirm || !treeIsReadyToKeep(read.preview)) {
    return Response.json(
      { preview, hints: read.hints, written: false },
      { status: confirm ? 422 : 200 },
    );
  }

  const requested =
    typeof body?.familyId === "string" && isUuid(body.familyId) ? body.familyId : undefined;
  try {
    const store = createJobStore();
    const familyId = await familyFor(store, requested);
    const kept = readFamilyRecord(text, {
      file: filename,
      lang,
      given,
      surname,
      answerSalt: familyId,
    });
    const rows = mapFamilyTree(familyId, kept.tree);
    await store.saveIntake(familyId, rows);
    if (kept.tree.answers?.length) await saveResearchAnswers(familyId, kept.tree.answers);
    const { token, hash } = mintViewToken();
    await store.setFamilyViewToken(familyId, hash);
    await writeViewToken(familyId, token);
    return Response.json({
      preview: forScreen(kept.preview),
      hints: kept.hints,
      written: true,
      familyId,
      tree: kept.tree,
      unplaced: rows.unplaced,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "save failed";
    return Response.json({ preview, written: false, error: message }, { status: 500 });
  }
}

async function familyFor(store: JobStore, requested: string | undefined): Promise<string> {
  if (requested) {
    const existing = await store.getFamilyAccess(requested);
    if (existing) return requested;
  }
  return store.createFamily("Family Journey");
}

function forScreen(preview: TreePreview): TreePreview {
  return {
    ...preview,
    issues: preview.issues.map((issue) => ({
      level: issue.level,
      code: issue.code,
      who: issue.who,
      detail: issue.code,
    })),
  };
}
