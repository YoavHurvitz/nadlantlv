// Copies the brand kit's single sources into this package: tokens.json and every illustration SVG.
// Run when the kit changes (BRAND_KIT defaults to /workspace/misham-kan/brand), then `npm run gen`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkg = path.resolve(here, "..");
const kit = process.env.BRAND_KIT || "/workspace/misham-kan/brand";
if (!fs.existsSync(path.join(kit, "tokens.json"))) {
  console.error(`brand kit not found at ${kit}; set BRAND_KIT`);
  process.exit(1);
}
fs.mkdirSync(path.join(pkg, "tokens"), { recursive: true });
fs.copyFileSync(path.join(kit, "tokens.json"), path.join(pkg, "tokens/tokens.json"));
fs.copyFileSync(path.join(kit, "tokens.css"), path.join(pkg, "tokens/kit-tokens.css"));
const dst = path.join(pkg, "assets/illustrations");
fs.rmSync(dst, { recursive: true, force: true });
let n = 0;
for (const group of ["map", "objects", "cities", "states"]) {
  fs.mkdirSync(path.join(dst, group), { recursive: true });
  for (const f of fs.readdirSync(path.join(kit, "illustrations", group))) {
    if (!f.endsWith(".svg")) continue;
    fs.copyFileSync(path.join(kit, "illustrations", group, f), path.join(dst, group, f));
    n++;
  }
}
fs.mkdirSync(path.join(pkg, "assets/logo"), { recursive: true });
for (const f of fs.readdirSync(path.join(kit, "logo"))) {
  if (f.endsWith(".svg"))
    fs.copyFileSync(path.join(kit, "logo", f), path.join(pkg, "assets/logo", f));
}
console.log(`synced tokens.json and ${n} illustrations from ${kit}`);
