import { existsSync } from "node:fs";
import path from "node:path";

export function repoRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(path.join(dir, "pnpm-workspace.yaml"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

export function dataDir(): string {
  const configured = process.env.DATA_DIR?.trim();
  if (!configured) return path.join(repoRoot(), ".data");
  return path.isAbsolute(configured) ? configured : path.resolve(repoRoot(), configured);
}
