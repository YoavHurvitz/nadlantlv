// Guards for the locked brand decisions. Runs on the generated sources, no browser needed: `pnpm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(pkg, p), "utf8");
const tokens = JSON.parse(read("tokens/tokens.json"));
const css = read("src/tokens/generated/tokens.css");
const ts = read("src/tokens/generated/tokens.ts");
const comp = read("src/styles/components.css");

const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));

test("wine is the only route accent; second origin = 75% width, same dash", () => {
  assert.match(css, /--mk-route-color:\s*var\(--mk-wine\)|--mk-route-color:\s*#7a2e2a/i);
  assert.match(ts, /"secondWidthScale": 0\.75/);
  assert.match(ts, /"dasharray": "1\.2 11"/);
});

test("keepsake lid is 1400ms rotation only, no fade", () => {
  assert.match(ts, /"durationMs": 1400/);
  assert.match(ts, /"fade": false/);
  const lidRules = comp.split("}").filter((r) => r.includes("mk-box-lid"));
  for (const r of lidRules) assert.doesNotMatch(r, /opacity/, `lid rule must not fade: ${r}`);
});

test("4.2 waiting line is the locked sentence", () => {
  assert.equal(
    tokens.copy?.waiting?.restore_4_2?.line ?? JSON.parse(ts.match(/"line": ("[^"]+")/)[1]),
    "מעבירים יד קלה על הסדקים והכתמים.",
  );
});

test("no spinners: no rotate keyframes or infinite spin in component styles", () => {
  assert.doesNotMatch(comp, /@keyframes[^{]*spin/i);
  assert.doesNotMatch(comp, /rotate\(360deg\)/);
});

test("every kit SVG is under 20KB and has a generated component", () => {
  const svgs = walk(path.join(pkg, "assets/illustrations")).filter((f) => f.endsWith(".svg"));
  assert.ok(svgs.length >= 54, `expected ≥54 SVGs, got ${svgs.length}`);
  const index = read("src/illustrations/generated/index.ts");
  for (const f of svgs) {
    assert.ok(fs.statSync(f).size < 20 * 1024, `${path.basename(f)} is over 20KB`);
    assert.ok(
      index.includes(`"${path.basename(f, ".svg")}"`),
      `${path.basename(f)} has no component`,
    );
  }
});

test("illustration components only take token colours (no raw hex in generated TSX)", () => {
  for (const f of walk(path.join(pkg, "src/illustrations/generated")).filter((x) =>
    x.endsWith(".tsx"),
  )) {
    assert.doesNotMatch(fs.readFileSync(f, "utf8"), /#[0-9a-f]{6}\b/i, path.basename(f));
  }
});

test("reduced motion is handled in component styles", () => {
  assert.match(comp, /prefers-reduced-motion:\s*reduce/);
  assert.match(comp, /html\.reduce-motion/);
});

test("Amatic keeps its role in Russian (only headline/body fonts swap)", () => {
  const ru = css.slice(css.indexOf(":lang(ru)"));
  assert.doesNotMatch(ru.slice(0, ru.indexOf("}")), /--mk-font-display\s*:/);
});
