import { isUuid, requeueRestore } from "@/lib/album-server";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isUuid(id)) return Response.json({ error: "not found" }, { status: 404 });
  const photo = await requeueRestore(id);
  if (!photo) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(photo);
}
