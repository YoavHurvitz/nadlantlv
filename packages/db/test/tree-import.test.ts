import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { readFamilyRecord } from "@fj/research";

import { FileJobStore } from "../src/file-store.ts";
import { saveResearchAnswers } from "../src/answers.ts";
import { parseJourneyForm, storyFromJourney, journeyFormToRows } from "../src/journey-form.ts";

const GEDCOM = `
0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Miriam /Cohen/
1 BIRT
2 DATE 1924
2 PLAC Odessa
1 FAMC @F1@
0 @I2@ INDI
1 NAME David /Cohen/
1 BIRT
2 DATE 1890
2 PLAC Odessa
1 DEAT
2 DATE 1960
2 PLAC Haifa
1 FAMS @F1@
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
1 MARR
2 DATE 1920
2 PLAC Warsaw
0 TRLR
`;

test("a confirmed tree keeps every person and links the buyer's answer to the subject", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "fj-tree-"));
  const previous = process.env.DATA_DIR;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.DATA_DIR = dir;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    const read = readFamilyRecord(GEDCOM, {
      lang: "he",
      given: "Miriam",
      surname: "Cohen",
      answerSalt: "preview",
      now: "2026-12-03T00:00:00.000Z",
    });
    const parsed = parseJourneyForm({
      preferredLang: "he",
      consentNameSearch: false,
      person: { given: "Miriam", surname: "Cohen", birthYear: 1924 },
      places: [
        { place: "Odessa", year: 1924, kind: "origin" },
        { place: "Haifa", year: 1960, kind: "arrival" },
      ],
      answers: [
        {
          id: "55555555-5555-4555-8555-555555555555",
          questionKey: "q1_name_and_state",
          personIds: ["p0"],
          placeId: "Odessa",
          stopId: "Odessa",
          text: "Odessa, as the family says it",
          lang: "he",
          source: "buyer",
          skipped: false,
          chips: [],
        },
      ],
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const store = new FileJobStore();
    const familyId = await store.createFamily("Family Journey");
    const story = storyFromJourney(parsed.value, read.tree, {
      answerSalt: familyId,
      now: "2026-12-03T00:00:00.000Z",
    });
    assert.equal(story.people.length, 2);
    assert.equal(story.subject, "pI1");
    const buyer = story.answers?.find((answer) => answer.source === "buyer");
    assert.deepEqual(buyer?.personIds, ["pI1"]);
    assert.equal(buyer?.stopId, "Odessa");
    const linked = story.answers?.find((answer) => answer.source === "tree");
    assert.equal(linked?.questionKey, "q10_register_implications");
    assert.ok(linked?.personIds.includes("pI2"));
    assert.equal(linked?.stopId, "Warsaw");
    const rows = journeyFormToRows(familyId, parsed.value, read.tree, {
      answerSalt: familyId,
      now: "2026-12-03T00:00:00.000Z",
    });
    assert.equal(rows.people.length, 2);
    assert.match(
      rows.people.find((person) => person.name === "Miriam Cohen")?.notes ?? "",
      /id pI1/,
    );
    assert.ok(rows.journeyStops.some((stop) => stop.place_name === "Warsaw"));
    assert.ok(rows.journeyStops.some((stop) => stop.place_name === "Haifa"));

    await store.saveIntake(
      familyId,
      journeyFormToRows(familyId, parsed.value, read.tree, {
        answerSalt: familyId,
        now: "2026-12-03T00:00:00.000Z",
      }),
    );
    await saveResearchAnswers(familyId, story.answers ?? []);
    const intake = await store.getIntake(familyId);
    assert.equal(intake.people.length, 2);
    assert.ok(intake.journeyStops.length >= 2);
    const jobId = await store.enqueue({
      photoId: null,
      familyId,
      step: "build_story",
      payload: { tree: story, consentNameSearch: false, lang: "he" },
    });
    assert.ok(jobId);
    const names = JSON.stringify(story.answers);
    assert.equal(names.includes("familysearch"), false);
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
