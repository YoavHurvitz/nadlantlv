import assert from "node:assert/strict";
import test from "node:test";
import { lookupPlace } from "../src/gazetteer.ts";
import {
  createProjector,
  joinRoutes,
  partialPath,
  representativeRoute,
  routePoly,
  unproject,
  type LonLat,
} from "../src/map-geometry.ts";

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

test("representativeRoute is the routePoly curve in longitude and latitude", () => {
  const points: LonLat[] = [odessaPoint(), haifaPoint()];
  const bbox = { w: 20, e: 40, s: 30, n: 55 };
  const scale = 20;
  const project = createProjector(bbox, scale);
  const poly = routePoly(points, project, 0.18);
  const fromPoly = poly.pts.map((point) => unproject(bbox, scale, point));
  const line = representativeRoute(points, 0.18);
  assert.ok(line.length > 20);
  assert.ok(Math.abs(line[0]![0] - points[0]![0]) < 1e-6);
  assert.ok(Math.abs(line[0]![1] - points[0]![1]) < 1e-6);
  assert.ok(Math.abs(line.at(-1)![0] - points[1]![0]) < 1e-6);
  assert.ok(Math.abs(line.at(-1)![1] - points[1]![1]) < 1e-6);
  const mid = line[Math.floor(line.length / 2)]!;
  const straight: LonLat = [
    (points[0]![0] + points[1]![0]) / 2,
    (points[0]![1] + points[1]![1]) / 2,
  ];
  assert.ok(Math.hypot(mid[0] - straight[0], mid[1] - straight[1]) > 0.05);
  const sample = fromPoly[Math.floor(fromPoly.length / 2)]!;
  assert.ok(Math.abs(sample[0] - mid[0]) < 1e-6);
  const joined = joinRoutes([line.slice(0, 5), line.slice(4)]);
  assert.equal(joined.length, line.length);
  assert.deepEqual(joined[4], line[4]);
});

function odessaPoint(): LonLat {
  return lookupPlace("אודסה")!.c;
}

function haifaPoint(): LonLat {
  return lookupPlace("Haifa")!.c;
}
