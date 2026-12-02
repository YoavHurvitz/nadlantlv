import { createJobStore } from "@fj/db";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const photo = await createJobStore().getPhoto(id);
  if (!photo) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(photo);
}
