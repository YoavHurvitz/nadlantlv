import { readFile } from "node:fs/promises";
import path from "node:path";

import type { AlbumMarks } from "@/components/album/types";

let pending: Promise<AlbumMarks> | null = null;

export function loadAlbumMarks(): Promise<AlbumMarks> {
  pending ??= (async () => {
    const root = path.join(process.cwd(), "public/brand/illustrations");
    const read = (file: string) => readFile(path.join(root, file), "utf8");
    return {
      upload: await read("states/upload.svg"),
      processing: await read("states/processing.svg"),
      success: await read("states/success.svg"),
      error: await read("states/error.svg"),
      frame: await read("objects/photo-frame.svg"),
      suitcase: await read("objects/suitcase.svg"),
      mic: await read("objects/microphone-archival.svg"),
    };
  })();
  return pending;
}
