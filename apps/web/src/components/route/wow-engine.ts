/**
 * Time-driven hero map. One clock, one family on the sheet, mask-drawn dotted legs.
 * Timings live in routeDraw so the sequence can change without rewriting this file.
 */
import { EXAMPLE_FAMILIES, type ExampleFamily, type ExampleKind } from "./example-families";
import { routeDraw, routeEase } from "./route-draw";

const BOARD = routeDraw.board;
const LON0 = -20;
const LAT1 = 66;
const PX = 20;
const SVGNS = "http://www.w3.org/2000/svg";

const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const Y1 = merc(LAT1);

export function projectMap(lon: number, lat: number): { x: number; y: number } {
  return {
    x: (lon - LON0) * PX,
    y: (Y1 - merc(lat)) * ((PX * 180) / Math.PI),
  };
}

function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function inkEase(amount: number) {
  const x1 = 0.22;
  const y1 = 0.61;
  const x2 = 0.36;
  const y2 = 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  let t = clamp(amount, 0, 1);
  for (let i = 0; i < 6; i += 1) {
    const slope = (3 * ax * t + 2 * bx) * t + cx;
    if (Math.abs(slope) < 1e-6) break;
    t -= (sampleX(t) - amount) / slope;
    t = clamp(t, 0, 1);
  }
  return sampleY(t);
}

export type MapPoint = {
  name: string;
  year: string;
  lon: number;
  lat: number;
  kind: ExampleKind;
};

type Pin = {
  name: string;
  year: string;
  kind: ExampleKind;
  x: number;
  y: number;
  at: number;
  el: HTMLDivElement;
  label: HTMLDivElement;
  leader: HTMLDivElement;
};

type Leg = {
  at: number;
  maskPath: SVGPathElement;
  mask: SVGMaskElement;
  visible: SVGPathElement;
  head: HTMLDivElement;
  ax: number;
  ay: number;
  cx: number;
  cy: number;
  bx: number;
  by: number;
};

type Scene = { pins: Pin[]; legs: Leg[]; done: number; root: SVGGElement; showLabels: boolean };

export type WowHooks = { onFirstArrival: () => void; onResult: () => void };

export type WowEngine = {
  stop: () => void;
  openForm: () => void;
  preview: (points: MapPoint[]) => void;
  drawTheirs: (points: MapPoint[]) => void;
  remeasure: () => void;
  destroy: () => void;
};

type Els = {
  stage: HTMLElement;
  cam: HTMLElement;
  example: SVGGElement;
  theirs: SVGGElement;
  layer: HTMLElement;
  card: HTMLElement;
  tag: HTMLElement;
};

export function mountWowEngine(els: Els, hooks: WowHooks): WowEngine {
  const reduced =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    new URLSearchParams(location.search).has("still");
  let stopped = reduced;
  let index = 0;
  let started = performance.now();
  let fading = false;
  let fadeAt = 0;
  let arrived = false;
  let mode: "cycle" | "form" | "theirs" = "cycle";
  let exampleOpacity = 1;
  let frame = 0;
  let theirStarted = 0;
  let resultSent = false;
  let follow = !reduced;
  const example = empty(els.example);
  const mine = empty(els.theirs);

  const mobile = () => window.matchMedia("(max-width: 760px)").matches;

  function freeBox() {
    const stage = els.stage.getBoundingClientRect();
    const card = els.card.getBoundingClientRect();
    if (mobile()) {
      const y1 = Math.max(140, card.top - stage.top - 8);
      return { x0: 0, x1: stage.width, y0: 52, y1, w: stage.width, h: y1 - 52 };
    }
    const x1 = Math.max(280, card.left - stage.left - 24);
    return { x0: 0, x1, y0: 0, y1: stage.height, w: x1, h: stage.height };
  }

  function build(scene: Scene, points: MapPoint[], bends: number[], t0: number) {
    clear(scene);
    const placed = points.map((point) => {
      const raw = projectMap(point.lon, point.lat);
      const outside = raw.x < 8 || raw.y < 8 || raw.x > BOARD.w - 8 || raw.y > BOARD.h - 8;
      return {
        ...point,
        x: outside ? clamp(raw.x, 40, BOARD.w - 40) : raw.x,
        y: outside ? clamp(raw.y, 40, BOARD.h - 40) : raw.y,
      };
    });
    for (const point of placed) {
      const pin = makePin(point);
      els.layer.append(pin.el, pin.leader, pin.label);
      scene.pins.push(pin);
    }
    for (let i = 0; i < placed.length - 1; i += 1) {
      const leg = makeLeg(scene, placed[i]!, placed[i + 1]!, bends[i] ?? -0.16);
      els.layer.append(leg.head);
      scene.legs.push(leg);
    }
    let t = t0;
    if (scene.pins[0]) scene.pins[0].at = t;
    t += routeDraw.dotMs + routeDraw.pauseMs;
    scene.legs.forEach((leg, i) => {
      leg.at = t;
      t += routeDraw.legMs;
      const next = scene.pins[i + 1];
      if (next) next.at = t;
      t += routeDraw.dotMs;
      if (i + 1 < scene.legs.length) t += routeDraw.pauseMs;
    });
    scene.done = scene.pins.length ? t : t0;
  }

  function loadFamily(family: ExampleFamily) {
    const bends = family.stops.length > 2 ? [-0.16, 0.13] : [-0.17];
    example.showLabels = true;
    build(example, [...family.stops], bends, routeDraw.startDelayMs);
    exampleOpacity = 1;
    els.tag.textContent = "דוגמה";
    started = performance.now();
    fading = false;
    follow = mode === "cycle" && !reduced;
  }

  function paint(now: number) {
    const free = freeBox();
    const stage = els.stage.getBoundingClientRect();
    let clock = reduced ? example.done : now - started;
    if (mode === "cycle" && !stopped && !reduced) {
      const arrival =
        (example.pins.at(-1)?.at ?? example.done) + routeDraw.dotMs + routeDraw.ctaLagMs;
      if (!arrived && clock >= arrival) {
        arrived = true;
        hooks.onFirstArrival();
      }
      if (!fading && clock >= example.done + routeDraw.holdMs) {
        if (index >= EXAMPLE_FAMILIES.length - 1) stopped = true;
        else {
          fading = true;
          fadeAt = now;
        }
      }
      if (fading) {
        const p = clamp((now - fadeAt) / routeDraw.fadeMs, 0, 1);
        exampleOpacity = 1 - inkEase(p);
        if (p >= 1) {
          index += 1;
          loadFamily(EXAMPLE_FAMILIES[index]!);
          clock = now - started;
        }
      }
    }
    const shown = mode === "theirs" || mode === "form" ? mine.pins : example.pins;
    const fit = fitStops(shown.length ? shown : example.pins, free);
    const theirsClock =
      mode === "form"
        ? 1e9
        : mode === "theirs"
          ? reduced
            ? mine.done + 1
            : now - theirStarted
          : -1;
    const head =
      mode === "theirs" ? headAt(mine, theirsClock) : headAt(example, Math.max(0, clock));
    const span = Math.max(
      1,
      (mode === "theirs" ? mine.done : example.done) - routeDraw.startDelayMs,
    );
    const along = reduced
      ? 1
      : clamp(
          mode === "theirs"
            ? (theirsClock - routeDraw.submitLegDelayMs) / span
            : (Math.max(0, clock) - routeDraw.startDelayMs) / span,
          0,
          1,
        );
    const gain = follow && !reduced ? routeEase(along) : 0;
    const zoom = fit.z * (1 + (routeDraw.camera.to - routeDraw.camera.from) * gain);
    const followK = mobile() ? routeDraw.followMobile : routeDraw.follow;
    const focal = { x: free.x0 + free.w / 2, y: free.y0 + free.h / 2 };
    const covered = coverSheet(
      focal,
      follow ? fit.cx + (head.x - fit.cx) * followK : fit.cx,
      follow ? fit.cy + (head.y - fit.cy) * followK : fit.cy,
      zoom,
      stage.width,
      stage.height,
      mobile() ? free.y1 : stage.height,
    );
    els.cam.style.transform = `translate3d(${(focal.x - covered.cx * covered.z).toFixed(2)}px, ${(focal.y - covered.cy * covered.z).toFixed(2)}px, 0) scale(${covered.z.toFixed(4)})`;
    const cam = covered;
    const exampleStill = reduced || (stopped && clock >= example.done);
    drawScene(example, clock, exampleOpacity, cam, focal, free, exampleStill);
    drawScene(mine, theirsClock, 1, cam, focal, free, reduced);
    if (mode === "theirs" && !resultSent && (reduced || theirsClock >= mine.done + 150)) {
      resultSent = true;
      hooks.onResult();
    }
  }

  function loop() {
    paint(performance.now());
    frame = requestAnimationFrame(loop);
  }

  loadFamily(EXAMPLE_FAMILIES[0]!);
  if (reduced) {
    stopped = true;
    follow = false;
    arrived = true;
    paint(performance.now());
    hooks.onFirstArrival();
  } else frame = requestAnimationFrame(loop);

  const onScroll = () => {
    if (window.scrollY > 24) stop();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", paintNow);

  function paintNow() {
    paint(performance.now());
  }

  function stop() {
    if (stopped || mode !== "cycle") return;
    stopped = true;
    if (fading) {
      fading = false;
      exampleOpacity = 1;
    }
    paintNow();
  }

  return {
    stop,
    openForm() {
      stop();
      mode = "form";
      example.showLabels = false;
      exampleOpacity = routeDraw.exampleFormFade;
      follow = false;
      paintNow();
    },
    preview(points) {
      mode = "form";
      follow = false;
      mine.showLabels = true;
      build(mine, points, [], 0);
      for (const leg of mine.legs) leg.at = Number.POSITIVE_INFINITY;
      paintNow();
    },
    drawTheirs(points) {
      mode = "theirs";
      resultSent = false;
      example.showLabels = false;
      exampleOpacity = routeDraw.exampleFade;
      els.tag.textContent = "המסלול של המשפחה שלך";
      mine.showLabels = true;
      const bends = points.length > 2 ? [-0.16, 0.13] : [-0.17];
      build(mine, points, bends, routeDraw.submitLegDelayMs);
      theirStarted = performance.now();
      follow = !reduced;
      if (reduced) {
        paintNow();
        if (!resultSent) {
          resultSent = true;
          hooks.onResult();
        }
      }
    },
    remeasure: paintNow,
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", paintNow);
      clear(example);
      clear(mine);
    },
  };
}

function empty(root: SVGGElement): Scene {
  return { pins: [], legs: [], done: 0, root, showLabels: true };
}

function clear(scene: Scene) {
  for (const pin of scene.pins) {
    pin.el.remove();
    pin.leader.remove();
    pin.label.remove();
  }
  for (const leg of scene.legs) {
    leg.head.remove();
    leg.mask.remove();
    leg.visible.remove();
  }
  scene.pins = [];
  scene.legs = [];
}

function makePin(point: {
  name: string;
  year: string;
  kind: ExampleKind;
  x: number;
  y: number;
}): Pin {
  const el = document.createElement("div");
  el.className = `wow-pin ${point.kind}`;
  el.innerHTML =
    point.kind === "dest"
      ? '<i class="pulse"></i><i class="ring"></i><i class="core"></i>'
      : '<i class="pulse"></i><i class="core"></i>';
  const label = document.createElement("div");
  label.className = "wow-lbl";
  const name = document.createElement("span");
  name.className = "nm";
  name.textContent = point.name;
  label.append(name);
  if (point.year) {
    const year = document.createElement("span");
    year.className = "yr";
    year.textContent = point.year;
    label.append(year);
  }
  const leader = document.createElement("div");
  leader.className = "wow-leader";
  return { ...point, at: 0, el, label, leader };
}

function makeLeg(
  scene: Scene,
  a: { x: number; y: number },
  b: { x: number; y: number },
  bend: number,
): Leg {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (bend < 0) {
    nx = -nx;
    ny = -ny;
  }
  const k = Math.abs(bend) * len;
  const cx = (a.x + b.x) / 2 + nx * k;
  const cy = (a.y + b.y) / 2 + ny * k;
  const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  const mask = document.createElementNS(SVGNS, "mask");
  const id = `wow-${Math.random().toString(36).slice(2, 8)}`;
  mask.id = id;
  mask.setAttribute("maskUnits", "userSpaceOnUse");
  mask.setAttribute("width", String(BOARD.w));
  mask.setAttribute("height", String(BOARD.h));
  const maskPath = document.createElementNS(SVGNS, "path");
  maskPath.setAttribute("d", d);
  maskPath.setAttribute("pathLength", "100");
  maskPath.setAttribute("fill", "none");
  maskPath.setAttribute("stroke", "#fff");
  maskPath.setAttribute("stroke-width", "28");
  maskPath.setAttribute("stroke-linecap", "round");
  maskPath.setAttribute("stroke-dasharray", "100");
  maskPath.setAttribute("stroke-dashoffset", "100");
  mask.append(maskPath);
  scene.root.ownerSVGElement?.querySelector("defs")?.append(mask);
  const visible = document.createElementNS(SVGNS, "path");
  visible.setAttribute("d", d);
  visible.setAttribute("fill", "none");
  visible.setAttribute("stroke", "#9A3B2B");
  visible.setAttribute("stroke-linecap", "round");
  visible.setAttribute("mask", `url(#${id})`);
  scene.root.append(visible);
  const head = document.createElement("div");
  head.className = "wow-head";
  return { at: 0, maskPath, mask, visible, head, ax: a.x, ay: a.y, cx, cy, bx: b.x, by: b.y };
}

function quad(u: number, leg: Leg) {
  const k = 1 - u;
  return {
    x: k * k * leg.ax + 2 * k * u * leg.cx + u * u * leg.bx,
    y: k * k * leg.ay + 2 * k * u * leg.cy + u * u * leg.by,
  };
}

function headAt(scene: Scene, clock: number) {
  const first = scene.pins[0];
  if (!first) return { x: BOARD.w / 2, y: BOARD.h / 2 };
  let point = { x: first.x, y: first.y };
  for (const leg of scene.legs) {
    if (clock >= leg.at)
      point = quad(routeEase(clamp((clock - leg.at) / routeDraw.legMs, 0, 1)), leg);
  }
  return point;
}

/** Keep the engraved sheet covering the stage. A route never pans onto bare paper. */
function coverSheet(
  focal: { x: number; y: number },
  cx: number,
  cy: number,
  z: number,
  stageW: number,
  stageH: number,
  coverBottom: number,
) {
  const minZ = Math.max(stageW / BOARD.w, stageH / BOARD.h, 0.2);
  const zz = Math.max(z, minZ);
  const minCx = focal.x / zz;
  const maxCx = (focal.x - stageW) / zz + BOARD.w;
  const minCy = focal.y / zz;
  // On a phone the card covers the bottom of the stage. The sheet only has to
  // reach that edge, so a southern stop can sit in the map above the card.
  const maxCy = (focal.y - coverBottom) / zz + BOARD.h;
  return {
    z: zz,
    cx: clamp(cx, Math.min(minCx, maxCx), Math.max(minCx, maxCx)),
    cy: clamp(cy, Math.min(minCy, maxCy), Math.max(minCy, maxCy)),
  };
}

function fitStops(pins: Pin[], free: { w: number; h: number }) {
  if (!pins.length) return { cx: BOARD.w / 2, cy: BOARD.h / 2, z: 0.45 };
  const xs = pins.map((pin) => pin.x);
  const ys = pins.map((pin) => pin.y);
  const bw = Math.max(Math.max(...xs) - Math.min(...xs), 280);
  const bh = Math.max(Math.max(...ys) - Math.min(...ys), 180);
  const z = clamp(Math.min((free.w * 0.62) / bw, (free.h * 0.52) / bh), 0.28, 1.35);
  return {
    cx: (Math.min(...xs) + Math.max(...xs)) / 2,
    cy: (Math.min(...ys) + Math.max(...ys)) / 2,
    z,
  };
}

function drawScene(
  scene: Scene,
  clock: number,
  opacity: number,
  cam: { cx: number; cy: number; z: number },
  focal: { x: number; y: number },
  free: { x0: number; x1: number; y0: number; y1: number },
  still: boolean,
) {
  scene.root.style.opacity = String(opacity);
  const w = 3.6 / Math.max(cam.z, 0.3);
  for (const leg of scene.legs) {
    leg.visible.setAttribute("stroke-width", w.toFixed(2));
    leg.visible.setAttribute("stroke-dasharray", `0.01 ${(w * 2.7).toFixed(2)}`);
    const pr = clamp((clock - leg.at) / routeDraw.legMs, 0, 1);
    const eased = still && clock >= leg.at ? 1 : routeEase(pr);
    leg.maskPath.setAttribute("stroke-dashoffset", (100 * (1 - eased)).toFixed(2));
    const drawing = !still && pr > 0 && pr < 1;
    leg.head.style.opacity = drawing ? String(opacity) : "0";
    if (drawing) {
      const pt = quad(eased, leg);
      const at = screen(pt.x, pt.y);
      leg.head.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
    }
  }
  const placed: PlacedLabel[] = [];
  const narrowWidth = free.x1 - free.x0;
  scene.pins.forEach((pin) => {
    const p = still && clock >= pin.at ? 1 : clamp((clock - pin.at) / routeDraw.dotMs, 0, 1);
    const e = inkEase(p);
    const at = screen(pin.x, pin.y);
    pin.el.style.opacity = String((p > 0 ? e : 0) * opacity);
    pin.el.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) scale(${(0.6 + 0.4 * e).toFixed(3)})`;
    const pulse = pin.el.querySelector<HTMLElement>(".pulse");
    if (pulse) {
      const q = still ? 1 : clamp((clock - pin.at) / routeDraw.ringMs, 0, 1);
      pulse.style.opacity = !still && p > 0 && q < 1 ? (0.55 * (1 - q)).toFixed(3) : "0";
      pulse.style.transform = `scale(${(1 + 1.8 * inkEase(q)).toFixed(3)})`;
    }
    const lp =
      still && clock >= pin.at
        ? 1
        : clamp((clock - pin.at - routeDraw.labelLagMs) / routeDraw.labelMs, 0, 1);
    const le = scene.showLabels ? inkEase(lp) : 0;
    const box = pin.label.getBoundingClientRect();
    const width = Math.max(box.width, 24);
    const height = Math.max(box.height, 36);
    const dir = labelDir(pin);
    const off = pin.kind === "dest" ? 22 : 16;
    const inland = /חיפה|Haifa/i.test(pin.name) ? 12 : 0;
    const lx = clamp(
      at.x + dir[0] * (off + width / 2) - width / 2 + inland,
      free.x0 + 6,
      Math.max(free.x0 + 6, free.x1 - width - 6),
    );
    const ly = clamp(
      at.y + dir[1] * (off + height / 2) - height / 2,
      free.y0 + 6,
      Math.max(free.y0 + 6, free.y1 - height - 6),
    );
    placed.push({ x: lx, y: ly, width, height, le, pinX: at.x, pinY: at.y, clamped: false });
  });
  const narrow = narrowWidth < 520;
  if (narrow) separateLabels(placed, free);
  const haifaEast = narrowHaifaEast(narrowWidth);
  placed.forEach((label, i) => {
    const pin = scene.pins[i];
    if (!pin) return;
    if (haifaEast && /חיפה|Haifa/i.test(pin.name)) label.x += haifaEast;
    pin.label.style.opacity = String(label.le * opacity);
    pin.label.style.transform = `translate3d(${label.x.toFixed(1)}px, ${(label.y + (1 - label.le) * routeDraw.labelRisePx).toFixed(1)}px, 0)`;
    placeLeader(pin.leader, label, label.le * opacity);
  });

  function screen(x: number, y: number) {
    return { x: focal.x + (x - cam.cx) * cam.z, y: focal.y + (y - cam.cy) * cam.z };
  }
}

/** Land side of the pin. Aden sits south-east, off Sana'a's caption. */
function labelDir(pin: Pin): [number, number] {
  if (/קזבלנקה|Casablanca/i.test(pin.name)) return [0.9, -0.25];
  if (/צנעא|Sana/i.test(pin.name)) return [1, -0.2];
  if (/חיפה|Haifa/i.test(pin.name)) return [0.65, 0.9];
  if (/עדן|Aden/i.test(pin.name)) return [0.45, 1];
  if (pin.kind === "org") return [-0.35, -1];
  if (pin.kind === "dest") return [0.15, 1];
  return [0, -1];
}

type PlacedLabel = {
  x: number;
  y: number;
  width: number;
  height: number;
  le: number;
  pinX: number;
  pinY: number;
  /** True only after the 60px reach clamp moved this caption. */
  clamped: boolean;
};

const LABEL_REACH = 60;

function boxesClose(a: PlacedLabel, b: PlacedLabel) {
  const horiz = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const vert = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return horiz > -28 && vert > -18;
}

function withinReach(label: PlacedLabel, x: number, y: number) {
  const dx = x + label.width / 2 - label.pinX;
  const dy = y + label.height / 2 - label.pinY;
  return Math.hypot(dx, dy) <= LABEL_REACH;
}

/** On a narrow map, separate captions without walking them off their pins. */
function separateLabels(
  placed: PlacedLabel[],
  free: { x0: number; x1: number; y0: number; y1: number },
) {
  for (let pass = 0; pass < 4; pass += 1) {
    let moved = false;
    for (let i = 1; i < placed.length; i += 1) {
      const label = placed[i];
      if (!label) continue;
      for (let j = 0; j < i; j += 1) {
        const other = placed[j];
        if (!other || !boxesClose(label, other)) continue;
        const south = { x: label.x, y: label.y + Math.min(label.height + 8, 28) };
        const east = { x: label.x + 28, y: label.y };
        const west = { x: label.x - 28, y: label.y };
        const next = [south, east, west].find(
          (spot) => withinReach(label, spot.x, spot.y) && !boxesClose({ ...label, ...spot }, other),
        );
        if (next) {
          label.x = next.x;
          label.y = next.y;
        }
        label.x = clamp(label.x, free.x0 + 4, Math.max(free.x0 + 4, free.x1 - label.width - 4));
        label.y = clamp(label.y, free.y0 + 4, Math.max(free.y0 + 4, free.y1 - label.height - 4));
        moved = true;
      }
    }
    if (!moved) break;
  }
  for (const label of placed) {
    const dx = label.x + label.width / 2 - label.pinX;
    const dy = label.y + label.height / 2 - label.pinY;
    const dist = Math.hypot(dx, dy);
    if (dist <= LABEL_REACH) continue;
    const scale = LABEL_REACH / dist;
    label.x = label.pinX + dx * scale - label.width / 2;
    label.y = label.pinY + dy * scale - label.height / 2;
    label.clamped = true;
  }
}

/** Extra east on a phone, after the reach clamp. 8px at 360, 6px by 414. Desktop adds none. */
function narrowHaifaEast(freeWidth: number): number {
  if (freeWidth >= 520) return 0;
  if (freeWidth <= 370) return 8;
  if (freeWidth <= 400) return 7;
  return 6;
}

function placeLeader(leader: HTMLDivElement, label: PlacedLabel, opacity: number) {
  if (!label.clamped || opacity < 0.05) {
    leader.style.opacity = "0";
    return;
  }
  const dx = label.x + label.width / 2 - label.pinX;
  const dy = label.y + label.height / 2 - label.pinY;
  const dist = Math.hypot(dx, dy);
  leader.style.opacity = String(Math.min(opacity, 0.55));
  leader.style.width = `${dist.toFixed(1)}px`;
  leader.style.transform = `translate3d(${label.pinX.toFixed(1)}px, ${label.pinY.toFixed(1)}px, 0) rotate(${Math.atan2(dy, dx)}rad)`;
}
