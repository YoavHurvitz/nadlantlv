import assert from "node:assert/strict";
import test from "node:test";
import { parseGedcom, parseGedcomDate } from "../src/gedcom.ts";
import { researchQueries, validateFamilyTree } from "../src/familytree.ts";
import { assertPlaceYearQuery, collectPersonNames } from "../src/privacy.ts";

const GEDCOM_551 = `
0 HEAD
1 GEDC
2 VERS 5.5.1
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
1 NOTE Came with one
2 CONT trunk.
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
1 EMIG
2 PLAC Odessa
2 DATE 1925
1 FAMS @F1@
0 @I3@ INDI
1 NAME Leah /Levi/
2 GIVN Leah
2 SURN Levi
1 SEX F
1 BIRT
2 DATE BET 1894 AND 1896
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

const GEDCOM_7 = `
0 HEAD
1 GEDC
2 VERS 7.0
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Ruth
2 GIVN Ruth
2 SURN Mizrahi
1 SEX F
1 BIRT
2 DATE 1938
2 PLAC Baghdad
1 FAMC @F1@
0 @I2@ INDI
1 NAME Yosef
2 GIVN Yosef
2 SURN Mizrahi
1 SEX M
1 BIRT
2 DATE 1905
2 PLAC Baghdad
1 FAMS @F1@
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
0 TRLR
`;

test("parseGedcomDate keeps exact, approximate, and ranges", () => {
  assert.equal(parseGedcomDate("11 APR 1924"), "1924-04-11");
  assert.equal(parseGedcomDate("ABT 1890"), "~1890");
  assert.equal(parseGedcomDate("BET 1894 AND 1896"), "1894/1896");
  assert.equal(parseGedcomDate("1920"), "1920");
  assert.equal(parseGedcomDate(""), null);
});

test("GEDCOM 5.5.1 becomes familytree.json with the youngest child as subject", () => {
  const tree = parseGedcom(GEDCOM_551, { file: "/tmp/family.ged", today: "2026-12-02" });
  assert.equal(tree.source?.type, "GEDCOM 5.5.1");
  assert.equal(tree.source?.file, "family.ged");
  assert.equal(tree.subject, "pI1");
  const miriam = tree.people.find((person) => person.id === "pI1");
  assert.equal(miriam?.given, "Miriam");
  assert.equal(miriam?.surname, "Cohen");
  assert.equal(miriam?.birth?.date, "1924-04-11");
  assert.equal(miriam?.birth?.place, "Odessa");
  assert.equal(miriam?.father, "pI2");
  assert.equal(miriam?.mother, "pI3");
  assert.equal(miriam?.notes, "Came with one trunk.");
  const david = tree.people.find((person) => person.id === "pI2");
  assert.equal(david?.living, false);
  assert.equal(david?.death?.place, "Haifa");
  assert.equal(david?.residences?.[0]?.type, "emig");
  assert.equal(david?.residences?.[0]?.date, "1925");
  assert.equal(tree.events?.[0]?.type, "marriage");
  assert.equal(tree.events?.[0]?.place, "Warsaw");
  assert.deepEqual(tree.events?.[0]?.people, ["pI2", "pI3"]);
  const check = validateFamilyTree(tree);
  assert.equal(check.ok, true, check.errors.join("; "));
});

test("GEDCOM 7 individuals import and e-Devlet is not a source type", () => {
  const tree = parseGedcom(GEDCOM_7, { today: "2026-12-02" });
  assert.equal(tree.source?.type, "GEDCOM 7.0");
  assert.equal(tree.subject, "pI1");
  assert.equal(tree.people.find((person) => person.id === "pI1")?.birth?.place, "Baghdad");
  assert.equal(JSON.stringify(tree).includes("e-Devlet"), false);
});

test("research queries from a GEDCOM tree name places and years, not people", () => {
  const tree = parseGedcom(GEDCOM_551, { today: "2026-12-02" });
  const queries = researchQueries(tree);
  assert.ok(
    queries.some((query) => query.includes("Odessa") && query.includes("Jewish community")),
  );
  const names = collectPersonNames(tree);
  for (const query of queries) assertPlaceYearQuery(query, names, false);
  assert.throws(
    () => assertPlaceYearQuery("Cohen emigration 1924", names, false),
    /without consent/,
  );
  assert.doesNotThrow(() => assertPlaceYearQuery("Cohen emigration 1924", names, true));
});
