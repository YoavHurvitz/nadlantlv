import { createJobStore } from "@fj/db";

import { isUuid } from "@/lib/album-server";

export const dynamic = "force-dynamic";

const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isUuid(id)) return Response.json({ error: "not found" }, { status: 404 });
  const store = createJobStore();
  const existing = await store.getPhoto(id);
  if (!existing) return Response.json({ error: "not found" }, { status: 404 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "file required" }, { status: 400 });
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "file is larger than 12MB" }, { status: 400 });
  }
  const type = file.type || "audio/webm";
  if (!type.startsWith("audio/")) {
    return Response.json({ error: "audio required" }, { status: 400 });
  }
  const extension = type.includes("mp4") || type.includes("m4a") ? "m4a" : "webm";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const audioUrl = await store.saveOriginal({
    photoId: id,
    bytes,
    contentType: type,
    filename: `voice.${extension}`,
  });
  const photo = await store.patchAlbum(id, { audioUrl });
  return Response.json(photo);
}
