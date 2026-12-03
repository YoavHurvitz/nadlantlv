// Every --mk-* variable in the hand-written kit file brand/tokens.css must exist in the generated
// tokens.css with the same value (whitespace-normalised). Skips when the kit is not on this machine.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Default: the kit file vendored by sync:brand (tokens/kit-tokens.css). BRAND_KIT checks a live kit instead.
const kitCss = process.env.BRAND_KIT
  ? path.join(process.env.BRAND_KIT, "tokens.css")
  : path.join(pkg, "tokens/kit-tokens.css");
if (!fs.existsSync(kitCss)) {
  console.log("parity: kit tokens.css not present, skipped");
  process.exit(0);
}
const parse = (s) => {
  const root = s.slice(s.indexOf(":root"), s.indexOf("}", s.indexOf(":root")));
  const out = {};
  for (const m of root.matchAll(/(--mk-[a-z0-9-]+)\s*:\s*([^;]+);/g))
    out[m[1]] = m[2].replace(/\s+/g, " ").trim().toLowerCase();
  return out;
};
const kit = parse(fs.readFileSync(kitCss, "utf8"));
const gen = parse(fs.readFileSync(path.join(pkg, "src/tokens/generated/tokens.css"), "utf8"));
const bad = Object.entries(kit).filter(([k, val]) => gen[k] !== val);
if (bad.length) {
  for (const [k, val] of bad) console.error(`parity: ${k} kit=${val} generated=${gen[k]}`);
  process.exit(1);
}
console.log(`parity: all ${Object.keys(kit).length} kit variables match the generated tokens`);
