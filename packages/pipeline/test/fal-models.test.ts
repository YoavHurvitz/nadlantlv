import assert from "node:assert/strict";
import test from "node:test";

import {
  FAL_ANIMATE_NEGATIVE,
  FAL_ANIMATE_PROMPT,
  FAL_MODELS,
  falEndpoint,
  falQueueBody,
} from "../src/fal-models.ts";

test("restore leaves color off, and animation does not ask the photo to breathe", () => {
  assert.equal(FAL_MODELS.restore.id, "fal-ai/image-apps-v2/photo-restoration");
  assert.equal(FAL_MODELS.colorize.id, "fal-ai/ddcolor");
  assert.equal(FAL_MODELS.animate.id, "fal-ai/ltx-video/image-to-video");
  assert.equal(FAL_MODELS.restore.id.includes("codeformer"), false);

  const restore = falQueueBody("restore", "https://cdn.example/original.jpg");
  assert.equal(restore.remove_scratches, true);
  assert.equal(restore.fix_colors, false);

  const animate = falQueueBody("animate", "https://cdn.example/original.jpg");
  assert.equal(animate.prompt, FAL_ANIMATE_PROMPT);
  assert.equal(/breath|zoom/i.test(FAL_ANIMATE_PROMPT), false);
  assert.equal(String(animate.negative_prompt).includes("breathing"), true);
  assert.equal(animate.negative_prompt, FAL_ANIMATE_NEGATIVE);

  assert.equal(falEndpoint("animate", { FAL_ANIMATE_MODEL: "fal-ai/other" }), "fal-ai/other");
});
