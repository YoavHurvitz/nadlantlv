import { retryFamilyStory, saveClaimPref, tickFamilyView } from "@/lib/family-access";
import { isUuid } from "@/lib/album-server";
import { readViewToken, writeViewToken } from "@/lib/view-cookie";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ familyId: string }> };

export async function GET(request: Request, { params }: Params) {
  const { familyId } = await params;
  if (!isUuid(familyId)) return Response.json({ error: "not found" }, { status: 404 });
  const token = await tokenFrom(request, familyId);
  const view = await tickFamilyView(familyId, token);
  if (!view || !token) return Response.json({ error: "not found" }, { status: 404 });
  if (new URL(request.url).searchParams.get("t")) await writeViewToken(familyId, token);
  return Response.json(view);
}

export async function PATCH(request: Request, { params }: Params) {
  const { familyId } = await params;
  if (!isUuid(familyId)) return Response.json({ error: "not found" }, { status: 404 });
  const body = (await request.json().catch(() => null)) as {
    claimId?: unknown;
    includeInFilm?: unknown;
    correction?: unknown;
  } | null;
  const claimId = typeof body?.claimId === "string" ? body.claimId : "";
  const token = await tokenFrom(request, familyId);
  const view = await saveClaimPref(familyId, token, claimId, {
    includeInFilm: typeof body?.includeInFilm === "boolean" ? body.includeInFilm : undefined,
    correction: typeof body?.correction === "string" ? body.correction : undefined,
  });
  if (!view) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(view);
}

export async function POST(request: Request, { params }: Params) {
  const { familyId } = await params;
  if (!isUuid(familyId)) return Response.json({ error: "not found" }, { status: 404 });
  const token = await tokenFrom(request, familyId);
  const view = await retryFamilyStory(familyId, token);
  if (!view) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(view);
}

async function tokenFrom(request: Request, familyId: string): Promise<string | null> {
  const query = new URL(request.url).searchParams.get("t") ?? "";
  const fromQuery = query.length >= 20 && query.length <= 200 ? query : null;
  return (await readViewToken(familyId)) ?? fromQuery;
}
