import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { FileJobStore } from "../src/file-store.ts";
import {
  journeyFormToFamilyTree,
  journeyFormToRows,
  parseJourneyForm,
} from "../src/journey-form.ts";
import { hashViewToken, mintViewToken, viewTokenMatches } from "../src/view-token.ts";

test("a view token matches only its hash", () => {
  const minted = mintViewToken();
  assert.equal(viewTokenMatches(minted.token, minted.hash), true);
  assert.equal(viewTokenMatches(minted.token, hashViewToken("other-token-value")), false);
  assert.equal(viewTokenMatches("", minted.hash), false);
});

test("file store keeps the token hash, stops, and report prefs", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "fj-family-"));
  const previous = process.env.DATA_DIR;
  process.env.DATA_DIR = dir;
  try {
    const store = new FileJobStore();
    const familyId = await store.createFamily("Family Journey");
    const { token, hash } = mintViewToken();
    await store.setFamilyViewToken(familyId, hash);
    const access = await store.getFamilyAccess(familyId);
    assert.equal(access?.viewTokenHash, hash);
    assert.equal(viewTokenMatches(token, access?.viewTokenHash ?? ""), true);

    const parsed = parseJourneyForm({
      preferredLang: "he",
      person: { given: "מרים", surname: "אברמוביץ" },
      places: [
        { place: "אודסה", year: 1924, kind: "origin" },
        { place: "חיפה", year: 1950, kind: "arrival" },
      ],
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const rows = journeyFormToRows(familyId, parsed.value);
    assert.equal(rows.unplaced.length, 0);
    await store.saveIntake(familyId, rows);
    const intake = await store.getIntake(familyId);
    assert.equal(intake.journeyStops.length, 2);
    assert.equal(intake.people[0]?.name.includes("מרים"), true);

    const tree = journeyFormToFamilyTree(parsed.value);
    const jobId = await store.enqueue({
      photoId: null,
      familyId,
      step: "build_story",
      payload: { tree, lang: "he" },
    });
    const claimed = await store.claimStoryJob(familyId);
    assert.equal(claimed?.id, jobId);
    assert.equal(await store.claimStoryJob(familyId), null);
    await store.setReportPrefs(familyId, {
      include: { "claim-1": false },
      corrections: { "claim-1": "נסעו ברכבת." },
    });
    const prefs = await store.getReportPrefs(familyId);
    assert.equal(prefs.include["claim-1"], false);
    assert.equal(prefs.corrections["claim-1"], "נסעו ברכבת.");
  } finally {
    if (previous === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = previous;
    await rm(dir, { recursive: true, force: true });
  }
});
