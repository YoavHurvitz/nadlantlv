import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { RESTORE_WAIT_LINE } from "../src/lib/photo-copy.ts";

test("the restore wait line is the one sentence from the brief", () => {
  assert.equal(RESTORE_WAIT_LINE, "מעבירים יד קלה על הסדקים והכתמים.");
  const wait = readFileSync(
    new URL("../src/components/photos/photo-wait.tsx", import.meta.url),
    "utf8",
  );
  assert.match(wait, /RESTORE_WAIT_LINE/);
  assert.equal(wait.includes("מחיר"), false);
  assert.equal(wait.includes("רכישה"), false);
  const animate = readFileSync(
    new URL("../src/components/photos/photo-animate.tsx", import.meta.url),
    "utf8",
  );
  assert.equal(animate.includes("fj-kenburns"), false);
  assert.match(animate, /useReducedMotion/);
});
