import { createJobStore, type AlbumPatch, type PhotoMotion, type RestoreChoice } from "@fj/db";

import { isUuid, saveAlbum } from "@/lib/album-server";

export const dynamic = "force-dynamic";

async function readPhoto(id: string) {
  if (!isUuid(id)) return null;
  return createJobStore().getPhoto(id);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const photo = await readPhoto(id);
  if (!photo) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(photo);
}

function choice(value: unknown): RestoreChoice | undefined {
  if (value === "pending" || value === "keep" || value === "original") return value;
  return undefined;
}

function motion(value: unknown): PhotoMotion | undefined {
  if (value === "pending" || value === "still" || value === "approved") return value;
  return undefined;
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isUuid(id)) return Response.json({ error: "not found" }, { status: 404 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "invalid" }, { status: 400 });

  const patch: AlbumPatch = {};
  if (typeof body.caption === "string") patch.caption = body.caption.slice(0, 280);
  else if (body.caption === null) patch.caption = null;
  if (typeof body.placeName === "string") patch.placeName = body.placeName.slice(0, 80);
  else if (body.placeName === null) patch.placeName = null;
  const restoreChoice = choice(body.restoreChoice);
  if (restoreChoice) patch.restoreChoice = restoreChoice;
  const nextMotion = motion(body.motion);
  if (nextMotion) patch.motion = nextMotion;
  if (Object.keys(patch).length === 0) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const photo = await saveAlbum(id, patch);
  if (!photo) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(photo);
}
