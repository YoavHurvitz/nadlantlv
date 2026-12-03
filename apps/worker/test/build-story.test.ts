import assert from "node:assert/strict";
import test from "node:test";
import type { FamilyMedia } from "@fj/pipeline/media";
import { parseGedcom, type ImageCredit } from "@fj/research";
import type { FetchLike } from "@fj/research";
import { JOB_BUILD_STORY, buildStory, renderStoryToFile } from "../src/build-story.ts";

const emptyFetch: FetchLike = async () => ({
  ok: true,
  status: 200,
  json: async () => ({}),
});

const GEDCOM = `
0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Miriam /Cohen/
1 SEX F
1 BIRT
2 DATE 1924
2 PLAC Odessa
1 FAMC @F1@
0 @I2@ INDI
1 NAME David /Cohen/
1 SEX M
1 BIRT
2 DATE 1890
2 PLAC Odessa
1 DEAT
2 DATE 1960
2 PLAC Haifa
1 EMIG
2 DATE 1925
2 PLAC Odessa
1 FAMS @F1@
0 @I3@ INDI
1 NAME Leah /Levi/
1 SEX F
1 BIRT
2 DATE 1895
2 PLAC Warsaw
1 FAMS @F1@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I3@
1 CHIL @I1@
1 MARR
2 DATE 1920
2 PLAC Warsaw
0 TRLR
`;

const media: FamilyMedia[] = [
  {
    id: "clip-david",
    familyId: "fam_cohen",
    personExternalId: "pI2",
    stage: "colorized",
    src: "https://files.example/david-color.jpg",
    credit: "משפחת כהן",
  },
];

const periodImages: ImageCredit[] = [
  {
    key: "odessa",
    title: "Odessa port",
    author: "A. Photographer",
    license: "Public domain",
    page: "https://commons.wikimedia.org/wiki/File:Odessa_port.jpg",
    place: "Odessa",
  },
];

test("build_story returns an outline, a storyboard, and rows, and does not query by name", async () => {
  const tree = parseGedcom(GEDCOM, { today: "2026-12-02" });
  tree.oral_history = [
    { about: ["pI2"], text: "They sailed from Odessa.", from: "Miriam's daughter" },
  ];
  const result = await buildStory({
    familyId: "fam_cohen",
    tree,
    media,
    periodImages,
    consentNameSearch: false,
    lang: "he",
    env: {},
    fetch: emptyFetch,
  });
  assert.equal(result.job, JOB_BUILD_STORY);
  assert.equal(result.lang, "he");
  assert.equal(result.narrationProvider, "stub");
  assert.deepEqual(
    result.outline.scenes
      .map((scene) => scene.year)
      .filter((year): year is number => year != null)
      .slice(0, 4),
    [1890, 1895, 1920, 1924],
  );
  const david = result.storyboard.scenes.find(
    (scene) => scene.personExternalId === "pI2" && scene.place === "Odessa",
  );
  assert.equal(david?.familyMedia[0]?.src, "https://files.example/david-color.jpg");
  assert.equal(david?.periodImage?.license, "Public domain");
  assert.ok(result.storyboard.scenes.some((scene) => scene.map?.route?.dotted === true));
  assert.equal(result.rows.people.length, 3);
  assert.ok(
    result.rows.journeyStops.some(
      (stop) => stop.note === "emig" && stop.place_name === "Odessa" && stop.year === 1925,
    ),
  );
  for (const query of result.researchQueries) {
    assert.equal(/cohen|miriam|david|leah|כהן/i.test(query), false, query);
    assert.match(query, /Odessa|Warsaw|Haifa/);
  }
  assert.match(result.storyboard.sourcesText.he, /ויקישיתוף/);
  await assert.rejects(
    () => renderStoryToFile(result.storyboard, "out.mp4"),
    /remotion\.dev\/license/,
  );
});

test("build_story fails when the tree is broken", async () => {
  await assert.rejects(
    () =>
      buildStory({
        familyId: "fam",
        tree: { subject: "nope", people: [{ id: "a", birth: { date: "1900", place: "Jaffa" } }] },
        lang: "en",
        env: {},
      }),
    /not usable/,
  );
});
