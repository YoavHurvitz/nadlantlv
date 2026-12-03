/**
 * Mercator projection and route curves for the map film.
 * Adapted from family-migration-story `assets/template/src/mapData.ts` (MIT, Fatih Kadir Akın).
 * Two endpoints become an arc. Three or more become a smooth curve.
 * A dotted route means the path is representative: the family's exact road or ship is unknown.
 * Coordinates are [longitude, latitude].
 */

export type LonLat = [number, number];
export type BBox = { w: number; e: number; s: number; n: number };

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

export const mercY = (lat: number): number =>
  Math.log(Math.tan(Math.PI / 4 + (lat * D2R) / 2)) * R2D;

export function createProjector(bb: BBox, scale = 20): (point: LonLat) => [number, number] {
  return ([lon, lat]) => [(lon - bb.w) * scale, (mercY(bb.n) - mercY(lat)) * scale];
}

export function unproject(bb: BBox, scale: number, point: [number, number]): LonLat {
  const lon = point[0] / scale + bb.w;
  const merc = mercY(bb.n) - point[1] / scale;
  const lat = (2 * Math.atan(Math.exp(merc * D2R)) - Math.PI / 2) * R2D;
  return [lon, lat];
}

function paddedBBox(points: LonLat[]): BBox {
  const lons = points.map((point) => point[0]);
  const lats = points.map((point) => point[1]);
  let w = Math.min(...lons);
  let e = Math.max(...lons);
  let s = Math.min(...lats);
  let n = Math.max(...lats);
  if (e - w < 1e-6) {
    w -= 0.5;
    e += 0.5;
  }
  if (n - s < 1e-6) {
    s -= 0.5;
    n += 0.5;
  }
  return { w, e, s, n };
}

/**
 * Geographic samples of one representative route.
 * The curve is `routePoly` (same bend the film stores on each map segment).
 * The web map draws these coordinates, so the site and the film share one path.
 */
export function representativeRoute(points: LonLat[], bend = 0.18): LonLat[] {
  if (points.length < 2) return points.map((point) => [point[0], point[1]]);
  const bbox = paddedBBox(points);
  const scale = 20;
  const poly = routePoly(points, createProjector(bbox, scale), bend);
  return poly.pts.map((point) => unproject(bbox, scale, point));
}

/** Join segment curves into one line, dropping the duplicated joint. */
export function joinRoutes(segments: LonLat[][]): LonLat[] {
  const out: LonLat[] = [];
  for (const segment of segments) {
    const start = out.length > 0 ? 1 : 0;
    for (let index = start; index < segment.length; index++) out.push(segment[index]!);
  }
  return out;
}

export type Poly = { pts: [number, number][]; cum: number[]; len: number };

const bez = (
  p0: number[],
  c1: number[],
  c2: number[],
  p1: number[],
  t: number,
): [number, number] => {
  const u = 1 - t;
  return [
    u * u * u * p0[0]! + 3 * u * u * t * c1[0]! + 3 * u * t * t * c2[0]! + t * t * t * p1[0]!,
    u * u * u * p0[1]! + 3 * u * u * t * c1[1]! + 3 * u * t * t * c2[1]! + t * t * t * p1[1]!,
  ];
};

export function routePoly(
  points: LonLat[],
  project: (point: LonLat) => [number, number],
  bend = 0.18,
): Poly {
  const pts = points.map(project);
  const out: [number, number][] = [];
  const steps = 28;
  if (pts.length === 2) {
    const a = pts[0]!;
    const b = pts[1]!;
    const c: [number, number] = [
      (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend,
      (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend,
    ];
    for (let i = 0; i <= steps * 2; i++) {
      const t = i / (steps * 2);
      const u = 1 - t;
      out.push([
        u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
        u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
      ]);
    }
  } else {
    out.push(pts[0]!);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i]!;
      const p1 = pts[i]!;
      const p2 = pts[i + 1]!;
      const p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      for (let j = 1; j <= steps; j++) out.push(bez(p1, c1, c2, p2, j / steps));
    }
  }
  const cum = [0];
  for (let i = 1; i < out.length; i++)
    cum.push(cum[i - 1]! + Math.hypot(out[i]![0] - out[i - 1]![0], out[i]![1] - out[i - 1]![1]));
  return { pts: out, cum, len: cum[cum.length - 1] ?? 0 };
}

export function pointAt(poly: Poly, distance: number): { x: number; y: number } {
  const target = Math.max(0, Math.min(poly.len, distance));
  let index = 1;
  while (index < poly.cum.length - 1 && poly.cum[index]! < target) index++;
  const a = poly.pts[index - 1]!;
  const b = poly.pts[index] ?? a;
  const span = (poly.cum[index] ?? 0) - (poly.cum[index - 1] ?? 0) || 1;
  const t = (target - (poly.cum[index - 1] ?? 0)) / span;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t };
}

export function partialPath(poly: Poly, fraction: number): string {
  if (fraction <= 0 || poly.pts.length === 0) return "";
  const end = pointAt(poly, poly.len * Math.min(1, fraction));
  let path = `M${poly.pts[0]![0].toFixed(2)},${poly.pts[0]![1].toFixed(2)}`;
  let index = 1;
  const target = poly.len * Math.min(1, fraction);
  while (index < poly.cum.length - 1 && poly.cum[index]! < target) {
    path += `L${poly.pts[index]![0].toFixed(2)},${poly.pts[index]![1].toFixed(2)}`;
    index++;
  }
  path += `L${end.x.toFixed(2)},${end.y.toFixed(2)}`;
  return path;
}

/** West, south, east, north. The original template calls this `cam`. */
export function cameraFor(points: LonLat[], fallback: BBox): [number, number, number, number] {
  if (!points.length) return [fallback.w, fallback.s, fallback.e, fallback.n];
  const lons = points.map((point) => point[0]);
  const lats = points.map((point) => point[1]);
  const padLon = Math.max(1.5, (Math.max(...lons) - Math.min(...lons)) * 0.3);
  const padLat = Math.max(1.2, (Math.max(...lats) - Math.min(...lats)) * 0.3);
  return [
    Math.min(...lons) - padLon,
    Math.min(...lats) - padLat,
    Math.max(...lons) + padLon,
    Math.max(...lats) + padLat,
  ];
}
