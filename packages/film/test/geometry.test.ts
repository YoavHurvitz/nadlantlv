import assert from "node:assert/strict";
import test from "node:test";
import { lookupPlace } from "../src/gazetteer.ts";
import { createProjector, partialPath, routePoly } from "../src/map-geometry.ts";

test("a two-point route bends past the straight line", () => {
  const project = createProjector({ w: 20, e: 40, s: 30, n: 55 }, 10);
  const odessa = lookupPlace("אודסה");
  const haifa = lookupPlace("Haifa");
  assert.ok(odessa && haifa);
  const poly = routePoly([odessa.c, haifa.c], project, 0.18);
  const straight = Math.hypot(
    poly.pts[poly.pts.length - 1]![0] - poly.pts[0]![0],
    poly.pts[poly.pts.length - 1]![1] - poly.pts[0]![1],
  );
  assert.ok(poly.len > straight);
  assert.equal(partialPath(poly, 0), "");
  assert.match(partialPath(poly, 1), /^M/);
});
