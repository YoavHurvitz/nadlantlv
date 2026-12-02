import assert from "node:assert/strict";
import test from "node:test";
import { orderFamilyMedia, type FamilyMedia } from "../src/media.ts";

test("family clips play restored, then colorized, then animated", () => {
  const media: FamilyMedia[] = [
    { id: "c", familyId: "f", stage: "animated", src: "c.mp4", credit: "העלאה משפחתית" },
    { id: "a", familyId: "f", stage: "restored", src: "a.jpg", credit: "העלאה משפחתית" },
    { id: "b", familyId: "f", stage: "colorized", src: "b.jpg", credit: "העלאה משפחתית" },
  ];
  assert.deepEqual(
    orderFamilyMedia(media).map((item) => item.stage),
    ["restored", "colorized", "animated"],
  );
});
