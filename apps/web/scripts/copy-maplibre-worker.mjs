import { copyFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const source = require.resolve("maplibre-gl/dist/maplibre-gl-worker.mjs");
const dest = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/maplibre-gl-worker.js",
);

await copyFile(source, dest);
