import { listResearchAnswers, saveResearchAnswers } from "@fj/db";
import { parseFamilyAnswers } from "@fj/research";

import { isUuid } from "@/lib/album-server";

export const dynamic = "force-dynamic";

/**
 * Read and store family answers. Nothing in this route contacts WhatsApp.
 * The buyer sends a wa.me link from their own phone.
 */
export async function GET(request: Request) {
  const familyId = new URL(request.url).searchParams.get("family") ?? "";
  if (!isUuid(familyId)) {
    return Response.json({ error: "family id is required" }, { status: 400 });
  }
  try {
    const answers = await listResearchAnswers(familyId);
    return Response.json({ familyId, answers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "read failed";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    familyId?: unknown;
    answers?: unknown;
  } | null;
  const familyId = typeof body?.familyId === "string" ? body.familyId : "";
  if (!isUuid(familyId)) {
    return Response.json({ error: "family id is required" }, { status: 400 });
  }
  const parsed = parseFamilyAnswers(body?.answers);
  if (!parsed.ok) {
    return Response.json({ error: parsed.errors[0] ?? "invalid" }, { status: 400 });
  }
  try {
    const answers = await saveResearchAnswers(familyId, parsed.value);
    return Response.json({ familyId, answers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "save failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
