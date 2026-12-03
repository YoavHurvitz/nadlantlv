import assert from "node:assert/strict";
import test from "node:test";

import { followUpStep, patchAfterStep } from "../src/settle.ts";

test("restore finishes as a still and does not enqueue animation", () => {
  assert.equal(followUpStep("restore", true), "colorize");
  assert.equal(followUpStep("restore", false), null);
  assert.equal(followUpStep("colorize", true), null);
  assert.equal(followUpStep("animate", true), null);
  assert.equal(patchAfterStep("restore", "still.jpg", false).status, "ready");
  assert.equal(patchAfterStep("restore", "still.jpg", true).status, "processing");
  assert.equal(patchAfterStep("colorize", "color.jpg", true).status, "ready");
  assert.deepEqual(patchAfterStep("animate", "clip.mp4", false), {
    animatedUrl: "clip.mp4",
    status: "ready",
  });
});
