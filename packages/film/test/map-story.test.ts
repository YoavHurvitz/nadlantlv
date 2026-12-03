import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { NIGHT, ROUTE_DRAW_MS, routeDrawFrames } from "../src/motion.ts";

const here = path.dirname(fileURLToPath(import.meta.url));

test("the map film draws a route in 1800ms and does not breathe a photograph", () => {
  assert.equal(ROUTE_DRAW_MS, 1800);
  assert.equal(routeDrawFrames(30), 54);
  assert.equal(NIGHT, "#0B1118");
  const source = readFileSync(path.join(here, "../src/MapStory.tsx"), "utf8");
  assert.match(source, /translate3d/);
  assert.match(source, /routeDrawFrames/);
  assert.match(source, /NIGHT/);
  assert.match(source, /reducedMotion/);
  assert.equal(/scale\(\$\{/.test(source), false);
  assert.equal(/spinner/i.test(source), false);
  assert.match(source, /map-geometry/);
});
