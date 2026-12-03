import { readFile } from "node:fs/promises";
import path from "node:path";

import { dataDir } from "@fj/db";

export const dynamic = "force-dynamic";

const SAFE = /^[a-zA-Z0-9._-]+$/;

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".m4a": "audio/mp4",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ photoId: string; file: string }> },
) {
  const { photoId, file } = await context.params;
  if (!SAFE.test(photoId) || !SAFE.test(file)) {
    return new Response("Bad request", { status: 400 });
  }

  const root = path.join(dataDir(), "media");
  const full = path.join(root, photoId, file);
  const relative = path.relative(root, full);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return new Response("Bad request", { status: 400 });
  }

  try {
    const bytes = await readFile(full);
    const type = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
    return new Response(bytes, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
