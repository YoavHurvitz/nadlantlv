import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { routeDraw, routeDrawDuration } from "../src/components/route/route-draw.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const DRAFT_KEYS = [
  "noCreditCard",
  "whyQuietLead",
  "plansLede",
  "deleteOnRequest",
  "deleteLegalTag",
  "sharingQuestion",
  "sharingAnswer",
  "sharingLegalTag",
  "deliveryQuestion",
  "deliveryAnswer",
  "deliveryTag",
  "paymentQuestion",
  "paymentAnswer",
  "paymentTag",
  "languagesTag",
] as const;

test("homepage placeholder copy lives in one Hebrew object", () => {
  const messages = JSON.parse(fs.readFileSync(path.join(root, "messages/he.json"), "utf8")) as {
    HomeDraft: Record<string, string>;
  };
  for (const key of DRAFT_KEYS) {
    assert.equal(typeof messages.HomeDraft[key], "string", key);
    assert.ok(messages.HomeDraft[key]!.length > 0, key);
  }
  assert.match(messages.HomeDraft.noCreditCard!, /מתחילים בלי כרטיס אשראי/);
  assert.match(messages.HomeDraft.deleteOnRequest!, /מוחקים הכול לפי בקשה/);
  assert.match(messages.HomeDraft.deliveryAnswer!, /נכתוב כאן זמן מדויק/);
  assert.match(messages.HomeDraft.sharingLegalTag!, /לאישור משפטי/);
});

test("homepage sections do not hardcode the offer prices", () => {
  const dir = path.join(root, "src/components/home");
  const files = fs.readdirSync(dir).filter((name) => name.endsWith(".tsx"));
  for (const name of files) {
    const source = fs.readFileSync(path.join(dir, name), "utf8");
    assert.doesNotMatch(source, /₪\s*299|₪\s*599|\b299\b|\b599\b/, name);
  }
});

test("route draw timings stay in one config and finish within four seconds", () => {
  assert.equal(routeDraw.legMs, 900);
  assert.equal(routeDraw.pauseMs, 250);
  assert.equal(routeDraw.strokeWidth, 2.5);
  assert.equal(routeDraw.titleFadeMs, 400);
  assert.equal(routeDraw.dotMs, 220);
  assert.equal(routeDraw.labelMs, 260);
  assert.equal(routeDraw.labelRisePx, 6);
  assert.deepEqual(routeDraw.ease, [0.65, 0, 0.35, 1]);
  assert.deepEqual(routeDraw.camera, { from: 1, to: 1.08 });
  assert.equal(routeDraw.exampleFade, 0.15);
  assert.ok(routeDrawDuration(3) <= 4000);
  assert.ok(routeDrawDuration(4) <= 4000);
});
