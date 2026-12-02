import assert from "node:assert/strict";
import test from "node:test";
import { parseGedcom } from "@fj/research";
import { journeyFormToRows, parseJourneyForm } from "../src/journey-form.ts";
import { mapFamilyTree } from "../src/map.ts";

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
1 FAMS @F1@
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
1 MARR
2 DATE 1920
2 PLAC Warsaw
0 TRLR
`;

test("familytree.json maps onto the existing people and journey_stops columns", () => {
  const tree = parseGedcom(GEDCOM, { today: "2026-12-02" });
  const rows = mapFamilyTree("fam_1", tree);
  assert.equal(rows.people.length, 2);
  const miriam = rows.people.find((person) => person.name === "Miriam Cohen");
  assert.equal(miriam?.birth_year, 1924);
  assert.match(miriam?.notes ?? "", /father pI2/);
  const odessa = rows.journeyStops.find(
    (stop) => stop.place_name === "Odessa" && stop.year === 1924,
  );
  assert.equal(odessa?.lat, 46.4825);
  assert.equal(odessa?.lng, 30.7233);
  assert.ok(
    rows.journeyStops.some((stop) => stop.place_name === "Haifa" && stop.note?.startsWith("death")),
  );
  assert.ok(rows.journeyStops.some((stop) => stop.place_name === "Warsaw" && stop.year === 1920));
  assert.equal(JSON.stringify(rows).includes("familysearch"), false);
});

test("the journey form accepts Hebrew text and refuses an empty place list", () => {
  const empty = parseJourneyForm({ person: { given: "מרים" }, places: [] });
  assert.equal(empty.ok, false);
  const parsed = parseJourneyForm({
    person: { given: "מרים", surname: "כהן", birthYear: 1924 },
    places: [
      { place: "אודסה", year: 1924, kind: "origin" },
      { place: "חיפה", year: 1925, yearEnd: 1960, kind: "arrival" },
    ],
    oralHistory: "המשפחה מספרת על אונייה.",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.preferredLang, "he");
  assert.equal(parsed.value.consentNameSearch, false);
  const rows = journeyFormToRows("fam_he", parsed.value);
  assert.equal(rows.people[0]?.name, "מרים כהן");
  assert.equal(rows.people[0]?.birth_year, 1924);
  const haifa = rows.journeyStops.find((stop) => stop.place_name === "חיפה");
  assert.equal(haifa?.year, 1925);
  assert.match(haifa?.note ?? "", /until 1960/);
  assert.ok(rows.journeyStops.some((stop) => stop.place_name === "אודסה"));
});
