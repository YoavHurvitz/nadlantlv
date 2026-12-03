import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { EXAMPLE_FAMILIES } from "../src/components/route/example-families.ts";
import { routeDraw, routeDrawDuration } from "../src/components/route/route-draw.ts";
import { normalizeContact } from "../src/lib/contact.ts";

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
  assert.match(messages.HomeDraft.deleteOnRequest!, /מדיניות פרטיות מלאה/);
  assert.match(messages.HomeDraft.sharingAnswer!, /מדיניות פרטיות מלאה/);
  assert.match(messages.HomeDraft.deliveryAnswer!, /נכתוב כאן זמן מדויק/);
  assert.doesNotMatch(messages.HomeDraft.plansLede!, /בלי כרטיס|בלי חיוב|בלי תשלום/);
  assert.doesNotMatch(messages.HomeDraft.paymentAnswer!, /בלי כרטיס|בלי חיוב|בלי תשלום/);
});

test("homepage components do not promise payment or deletion", () => {
  const dir = path.join(root, "src/components/home");
  const files = fs.readdirSync(dir).filter((name) => name.endsWith(".tsx"));
  const banned = /בלי תשלום|בלי חיוב|בלי כרטיס|מוחקים הכול/;
  for (const name of files) {
    const source = fs.readFileSync(path.join(dir, name), "utf8");
    assert.doesNotMatch(source, banned, name);
  }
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
  assert.equal(routeDraw.holdMs, 2500);
  assert.equal(routeDraw.fadeMs, 400);
  assert.equal(routeDraw.follow, 0.22);
  assert.equal(routeDraw.followMobile, 0.12);
  assert.equal(routeDrawDuration(3), 3300);
  assert.ok(routeDrawDuration(2) < routeDrawDuration(3));
});

test("the hero cycles four example routes and contact is an email or a phone", () => {
  assert.equal(EXAMPLE_FAMILIES.length, 4);
  assert.deepEqual(
    EXAMPLE_FAMILIES.map((family) => family.stops.map((stop) => stop.name)),
    [
      ["קזבלנקה", "מרסיי", "נמל חיפה"],
      ["חרקוב", "וינה", "לוד"],
      ["בגדד", "לוד"],
      ["בואנוס איירס", "חיפה"],
    ],
  );
  assert.deepEqual(normalizeContact("email", "a@b.co"), { ok: true, value: "a@b.co" });
  assert.deepEqual(normalizeContact("whatsapp", "050-123-4567"), {
    ok: true,
    value: "+972501234567",
  });
  assert.equal(normalizeContact("email", "not-an-email").ok, false);
  assert.equal(normalizeContact("whatsapp", "123").ok, false);
});
