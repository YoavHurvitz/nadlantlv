import assert from "node:assert/strict";
import test from "node:test";
import { StubNarration, type FamilyTree, type ImageCredit } from "@fj/research";
import type { FamilyMedia } from "@fj/pipeline/media";
import { renderStoryToFile } from "../src/remotion-contract.ts";
import { buildStoryPackage } from "../src/story.ts";
import { narrateStoryboard } from "../src/timeline.ts";

const tree: FamilyTree = {
  subject: "child",
  people: [
    {
      id: "david",
      given: "David",
      surname: "Cohen",
      sex: "M",
      birth: { date: "1890", place: "Odessa" },
      death: { date: "1960", place: "Haifa" },
      living: false,
      residences: [{ type: "emig", place: "Odessa", date: "1925" }],
    },
    {
      id: "leah",
      given: "Leah",
      surname: "Levi",
      sex: "F",
      birth: { date: "1895", place: "Warsaw" },
      living: false,
    },
    {
      id: "child",
      given: "Miriam",
      surname: "Cohen",
      sex: "F",
      birth: { date: "1924", place: "Odessa" },
      father: "david",
      mother: "leah",
      living: true,
    },
  ],
  events: [{ type: "marriage", people: ["david", "leah"], date: "1920", place: "Warsaw" }],
  oral_history: [{ about: ["david"], text: "הם הפליגו מאודסה.", from: "the family" }],
};

const media: FamilyMedia[] = [
  {
    id: "restored-david",
    familyId: "fam",
    personExternalId: "david",
    stage: "restored",
    src: "https://files.example/david-restored.jpg",
    credit: "העלאה משפחתית",
    caption: { he: "דוד", en: "David" },
  },
  {
    id: "animated-david",
    familyId: "fam",
    personExternalId: "david",
    stage: "animated",
    src: "https://files.example/david.mp4",
    credit: "העלאה משפחתית",
  },
];

const periodImages: ImageCredit[] = [
  {
    key: "odessa-port",
    title: "Port of Odessa",
    author: "Example Photographer",
    license: "CC BY-SA 4.0",
    page: "https://commons.wikimedia.org/wiki/File:Odessa.jpg",
    place: "Odessa",
  },
];

test("the outline interleaves branches by year and hedges tradition", () => {
  const { outline, storyboard, warnings } = buildStoryPackage({
    tree,
    media,
    periodImages,
    claims: [
      {
        place: "Haifa",
        when: "1948",
        confidence: "speculative",
        text: { he: "הרחוב שינה שם", en: "the street was renamed" },
        sources: ["a local history, p. 12"],
      },
    ],
  });
  assert.deepEqual(
    outline.scenes.map((scene) => scene.year).filter((year): year is number => year != null),
    [1890, 1895, 1920, 1924, 1925, 1960],
  );
  assert.equal(outline.title.he, "המסע של משפחת Cohen");
  const oral = outline.scenes.find((scene) => scene.confidence === "tradition");
  assert.match(oral?.line.he ?? "", /לפי המסופר במשפחה/);
  assert.match(oral?.line.en ?? "", /The family says/);
  const haifa = storyboard.scenes.find((scene) => scene.place === "Haifa");
  assert.match(haifa?.say.map((line) => line.he).join(" ") ?? "", /ייתכן/);
  assert.match(haifa?.say.map((line) => line.en).join(" ") ?? "", /Perhaps/);

  const odessa = storyboard.scenes.find(
    (scene) => scene.place === "Odessa" && scene.personExternalId === "david",
  );
  assert.ok(odessa?.periodImage);
  assert.equal(odessa?.periodImage?.author, "Example Photographer");
  assert.deepEqual(
    odessa?.familyMedia.map((item) => item.stage),
    ["restored", "animated"],
  );
  assert.equal(odessa?.map?.route, undefined);

  const warsaw = storyboard.scenes.find((scene) => scene.place === "Warsaw");
  assert.equal(warsaw?.map?.route?.dotted, true);

  const credits = storyboard.scenes.at(-1);
  assert.equal(credits?.kind, "credits");
  assert.ok(credits?.creditLines?.some((line) => line.includes("Example Photographer")));
  assert.ok(credits?.creditLines?.some((line) => line.includes("העלאה משפחתית")));
  assert.match(storyboard.sourcesText.en, /Natural Earth/);
  assert.equal(warnings.length, 0, warnings.join("; "));
});

test("narration timing uses the stub and rendering stays a TODO", async () => {
  const { storyboard } = buildStoryPackage({ tree, media, periodImages });
  const timeline = await narrateStoryboard(storyboard, new StubNarration(), "he");
  assert.equal(timeline.provider, "stub");
  assert.equal(timeline.lang, "he");
  assert.ok(timeline.totalFrames > timeline.fps);
  const first = timeline.scenes[0]?.lines[0];
  assert.ok(first && first.words.length > 0);
  await assert.rejects(
    () => renderStoryToFile(storyboard, "out/story.mp4"),
    /remotion\.dev\/license/,
  );
});
