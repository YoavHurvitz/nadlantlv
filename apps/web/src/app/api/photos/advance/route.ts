import { advanceStubFamily, isUuid } from "@/lib/album-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { familyId?: unknown } | null;
  const familyId = typeof body?.familyId === "string" ? body.familyId : "";
  if (!isUuid(familyId)) return Response.json({ error: "family required" }, { status: 400 });
  const result = await advanceStubFamily(familyId);
  return Response.json(result);
}
