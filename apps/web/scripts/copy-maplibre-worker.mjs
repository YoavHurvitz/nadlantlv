import { access, copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const workerName = "maplibre-gl-worker.mjs";

function resolveCandidates() {
  const candidates = [];

  try {
    candidates.push(require.resolve(`maplibre-gl/dist/${workerName}`));
  } catch {
    // Package exports can differ under pnpm on Vercel. Try the package root next.
  }

  try {
    const packageJson = require.resolve("maplibre-gl/package.json");
    candidates.push(path.join(path.dirname(packageJson), "dist", workerName));
  } catch {
    // maplibre-gl is not resolvable from this file. Walk node_modules below.
  }

  let dir = here;
  for (let i = 0; i < 8; i += 1) {
    candidates.push(path.join(dir, "node_modules", "maplibre-gl", "dist", workerName));
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  return [...new Set(candidates)];
}

async function existingFile(candidates) {
  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

const candidates = resolveCandidates();
const source = await existingFile(candidates);
if (!source) {
  throw new Error(
    `Could not find ${workerName}. Checked:\n${candidates.map((item) => `- ${item}`).join("\n")}`,
  );
}

const destDir = path.resolve(here, "../public");
await mkdir(destDir, { recursive: true });
await copyFile(source, path.join(destDir, "maplibre-gl-worker.js"));
