import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import type { FamilyAnswer } from "@fj/research";
import { listResearchAnswers, saveResearchAnswers } from "../src/answers.ts";
import { parseJourneyForm } from "../src/journey-form.ts";

test("answers round-trip in the file store and a skip stays empty", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "fj-answers-"));
  const previous = process.env.DATA_DIR;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.DATA_DIR = dir;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    const familyId = "11111111-1111-4111-8111-111111111111";
    const row: FamilyAnswer = {
      id: "22222222-2222-4222-8222-222222222222",
      questionKey: "q9_what_is_still_there",
      personIds: ["p0"],
      stopId: "חרקוב",
      placeId: "חרקוב",
      text: "העוגה של סבתא",
      chips: [],
      skipped: false,
      lang: "he",
      source: "buyer",
      createdAt: "2026-12-03T00:00:00.000Z",
      year: 1991,
    };
    const skipped: FamilyAnswer = {
      ...row,
      id: "33333333-3333-4333-8333-333333333333",
      questionKey: "q4_wars_and_violence",
      text: null,
      skipped: true,
      includeInFilm: false,
    };
    await saveResearchAnswers(familyId, [row, skipped]);
    const listed = await listResearchAnswers(familyId);
    assert.equal(listed.length, 2);
    assert.equal(
      listed.find((item) => item.questionKey === "q9_what_is_still_there")?.text,
      "העוגה של סבתא",
    );
    const war = listed.find((item) => item.questionKey === "q4_wars_and_violence");
    assert.equal(war?.skipped, true);
    assert.equal(war?.text, null);
    assert.equal(
      await listResearchAnswers("44444444-4444-4444-8444-444444444444").then((rows) => rows.length),
      0,
    );
  } finally {
    if (previous == null) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = previous;
    if (url == null) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = url;
    if (key == null) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = key;
    await rm(dir, { recursive: true, force: true });
  }
});

test("the journey form keeps a family answer and refuses a skipped sentence", () => {
  const parsed = parseJourneyForm({
    preferredLang: "ru",
    person: { given: "לאה" },
    places: [{ place: "אודסה", year: 1924, kind: "origin" }],
    answers: [
      {
        id: "a-q1",
        questionKey: "q1_name_and_state",
        text: "אודסה, כמו שאומרים בבית",
        lang: "ru",
        source: "buyer",
        personIds: [],
        chips: ["Русский"],
      },
    ],
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.preferredLang, "ru");
  assert.equal(parsed.value.answers?.[0]?.questionKey, "q1_name_and_state");
  const refused = parseJourneyForm({
    person: { given: "לאה" },
    places: [{ place: "אודסה", kind: "origin" }],
    answers: [
      {
        questionKey: "q6_other_side_of_mirror",
        skipped: true,
        text: "מישהו הגיע",
        lang: "he",
        source: "buyer",
      },
    ],
  });
  assert.equal(refused.ok, false);
  const future = parseJourneyForm({
    person: { given: "לאה" },
    places: [{ place: "אודסה", year: 2027, kind: "origin" }],
  });
  assert.equal(future.ok, false);
  const latest = parseJourneyForm({
    person: { given: "לאה" },
    places: [{ place: "אודסה", year: 2026, kind: "origin" }],
  });
  assert.equal(latest.ok, true);
});
