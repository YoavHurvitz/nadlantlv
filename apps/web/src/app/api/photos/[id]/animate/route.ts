import { enqueueAnimate, isUuid } from "@/lib/album-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isUuid(id)) return Response.json({ error: "not found" }, { status: 404 });
  const body = (await request.json().catch(() => null)) as { retry?: unknown } | null;
  const result = await enqueueAnimate(id, body?.retry === true);
  if ("status" in result && typeof result.status === "number" && "error" in result) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json(result);
}
