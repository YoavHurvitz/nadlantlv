import { createJobStore } from "@fj/db";

export const dynamic = "force-dynamic";

const MAX_BYTES = 12 * 1024 * 1024;

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extensionFor(file: File): string | null {
  const fromType = TYPES[file.type];
  if (fromType) return fromType;
  const match = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = match?.[1];
  if (ext === "jpeg" || ext === "jpg") return "jpg";
  if (ext === "png" || ext === "webp" || ext === "gif") return ext;
  return null;
}

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "file required" }, { status: 400 });
  }
  const extension = extensionFor(file);
  if (!extension) {
    return Response.json({ error: "use a jpg, png, webp, or gif" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "file is larger than 12MB" }, { status: 400 });
  }

  const familyField = form.get("familyId");
  const familyId =
    typeof familyField === "string" && UUID.test(familyField) ? familyField : undefined;
  const colorize = form.get("colorize") === "true";
  const photoId = crypto.randomUUID();

  try {
    const store = createJobStore();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const originalUrl = await store.saveOriginal({
      photoId,
      bytes,
      contentType: file.type || "image/jpeg",
      filename: `original.${extension}`,
    });
    const photo = await store.createPhotoWithJob({
      id: photoId,
      originalUrl,
      colorize,
      familyId,
    });
    return Response.json(photo);
  } catch (error) {
    const message = error instanceof Error ? error.message : "upload failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
