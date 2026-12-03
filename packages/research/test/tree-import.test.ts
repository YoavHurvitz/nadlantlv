import assert from "node:assert/strict";
import test from "node:test";
import { parseFamilyAnswers } from "../src/answers.ts";
import { researchQueries } from "../src/familytree.ts";
import { collectPersonNames, nameInQuery } from "../src/privacy.ts";
import {
  importFamilyRecord,
  readFamilyRecord,
  stableAnswerId,
  treeIsReadyToKeep,
  TreeImportError,
} from "../src/tree-import.ts";

const GEDCOM_55 = `
0 HEAD
1 GEDC
2 VERS 5.5
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Miriam /Cohen/
2 GIVN Miriam
2 SURN Cohen
1 SEX F
1 BIRT
2 DATE 11 APR 1924
2 PLAC Odessa
1 FAMC @F1@
0 @I2@ INDI
1 NAME David /Cohen/
2 GIVN David
2 SURN Cohen
1 SEX M
1 BIRT
2 DATE ABT 1890
2 PLAC Odessa
1 DEAT Y
2 DATE 1960
2 PLAC Haifa
1 FAMS @F1@
0 @I3@ INDI
1 NAME Leah /Levi/
2 GIVN Leah
2 SURN Levi
1 SEX F
1 BIRT
2 DATE 1894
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

const JSON_TREE = {
  subject: "child",
  source: { type: "familytree.json", file: "tree.json" },
  people: [
    {
      id: "child",
      given: "Noa",
      surname: "Levi",
      birth: { date: "1950", place: "Haifa" },
      father: "father",
      living: true,
    },
    {
      id: "father",
      given: "Avi",
      surname: "Levi",
      birth: { date: "1920", place: "Odessa" },
      registry: { locality: "Odessa", province: "Kherson", cilt_hane_bsn: "12/4" },
      living: false,
    },
  ],
  events: [{ type: "marriage", people: ["father"], date: "1948", place: "Haifa" }],
};

test("GEDCOM 5.5, 5.5.1 and 7 stay on the existing parser", () => {
  const tree = importFamilyRecord(GEDCOM_55, { file: "family.ged", today: "2026-12-03" });
  assert.equal(tree.format, "gedcom");
  assert.equal(tree.tree.source?.type, "GEDCOM 5.5");
  assert.equal(tree.tree.people.length, 3);
  const seven = GEDCOM_55.replace("VERS 5.5", "VERS 7.0");
  assert.equal(importFamilyRecord(seven).tree.source?.type, "GEDCOM 7.0");
  const fiveOne = GEDCOM_55.replace("VERS 5.5", "VERS 5.5.1");
  assert.equal(importFamilyRecord(fiveOne).tree.source?.type, "GEDCOM 5.5.1");
});

test("a pasted familytree.json is accepted and e-Devlet is refused", () => {
  const tree = importFamilyRecord(JSON.stringify(JSON_TREE), { file: "tree.json" });
  assert.equal(tree.format, "familytree.json");
  assert.equal(
    tree.tree.people.find((person) => person.id === "father")?.registry?.locality,
    "Odessa",
  );
  assert.throws(
    () =>
      importFamilyRecord(
        JSON.stringify({ source: { type: "e-Devlet" }, subject: "a", people: [{ id: "a" }] }),
      ),
    (error: unknown) => error instanceof TreeImportError && error.code === "edevlet",
  );
  assert.throws(
    () => importFamilyRecord("Miriam, 1924, Odessa"),
    (error: unknown) => error instanceof TreeImportError && error.code === "not-a-tree",
  );
});

test("preview counts people, generations, places and years, and blocks a broken date", () => {
  const read = readFamilyRecord(GEDCOM_55, {
    file: "family.ged",
    lang: "he",
    given: "Miriam",
    surname: "Cohen",
    answerSalt: "preview",
    now: "2026-12-03T00:00:00.000Z",
  });
  assert.equal(read.preview.peopleCount, 3);
  assert.equal(read.preview.generationCount, 2);
  assert.equal(read.hints.matched, true);
  assert.equal(read.hints.origin, "Odessa");
  assert.equal(read.hints.originYear, "1924");
  assert.equal(read.hints.arrival, "Haifa");
  assert.equal(read.hints.arrivalYear, "1960");
  assert.equal(read.preview.keepsYearOnly, true);
  assert.ok(
    read.preview.places.some((place) => place.place === "Warsaw" && place.years.includes(1920)),
  );
  const marriage = read.tree.answers?.find((answer) => answer.text?.includes("Warsaw"));
  assert.equal(marriage?.questionKey, "q10_register_implications");
  assert.equal(marriage?.source, "tree");
  assert.deepEqual(marriage?.personIds.sort(), ["pI2", "pI3"]);
  assert.equal(marriage?.stopId, "Warsaw");
  assert.equal(marriage?.year, 1920);
  assert.equal(marriage?.text?.includes("1920-"), false);
  assert.equal(treeIsReadyToKeep(read.preview), true);
  const parsed = parseFamilyAnswers(read.tree.answers);
  assert.equal(parsed.ok, true);

  const names = collectPersonNames(read.tree);
  for (const query of researchQueries(read.tree)) {
    assert.equal(nameInQuery(query, names), null, query);
  }

  const broken = readFamilyRecord(
    JSON.stringify({
      subject: "a",
      people: [
        { id: "a", given: "A", birth: { date: "1900", place: "Jaffa" }, death: { date: "1890" } },
      ],
    }),
    { lang: "en", now: "2026-12-03T00:00:00.000Z" },
  );
  assert.equal(broken.preview.ok, false);
  assert.ok(broken.preview.issues.some((issue) => issue.code === "death-before-birth"));
  assert.equal(treeIsReadyToKeep(broken.preview), false);
});

test("register answers keep a year-only date and the same id for the same family", () => {
  const first = readFamilyRecord(JSON.stringify(JSON_TREE), {
    lang: "he",
    answerSalt: "family-1",
    now: "2026-12-03T00:00:00.000Z",
  });
  const again = readFamilyRecord(JSON.stringify(JSON_TREE), {
    lang: "he",
    answerSalt: "family-1",
    now: "2026-12-03T00:00:00.000Z",
  });
  const other = readFamilyRecord(JSON.stringify(JSON_TREE), {
    lang: "he",
    answerSalt: "family-2",
    now: "2026-12-03T00:00:00.000Z",
  });
  const registry = first.tree.answers?.find(
    (answer) => answer.personIds.includes("father") && answer.placeId?.includes("Odessa"),
  );
  assert.ok(registry);
  assert.equal(registry?.year, 1920);
  assert.match(registry?.text ?? "", /השנה 1920/);
  assert.equal(registry?.text?.includes("-07-01"), false);
  assert.equal(
    registry?.id,
    again.tree.answers?.find((answer) => answer.placeId?.includes("Odessa"))?.id,
  );
  assert.notEqual(
    registry?.id,
    other.tree.answers?.find((answer) => answer.placeId?.includes("Odessa"))?.id,
  );
  assert.equal(stableAnswerId("family-1:q10:registry:father"), registry?.id);
});
