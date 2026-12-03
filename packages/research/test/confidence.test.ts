import assert from "node:assert/strict";
import test from "node:test";

import {
  SENSITIVE_TOPICS,
  confidenceLevels,
  defaultIncludeInFilm,
  renderConfidence,
} from "../src/confidence.ts";

test("four confidence levels, and Russian still needs a native reader", () => {
  assert.deepEqual(
    confidenceLevels.map((level) => level.key),
    ["documented", "probable", "tradition", "speculative"],
  );
  for (const level of confidenceLevels) {
    assert.equal(level.ru.needs_native_review, true);
    assert.equal(level.he.label.length > 0, true);
    assert.equal(level.en.label.length > 0, true);
  }
});

test("report and film sentences follow the spec templates", () => {
  const documented = renderConfidence({
    key: "documented",
    locale: "he",
    claim: "ב־1950 הגיעה מרים לחיפה.",
    source: "הארכיון",
  });
  assert.equal(documented.report, "על פי הארכיון, ב־1950 הגיעה מרים לחיפה.");
  assert.equal(documented.film, "ב־1950 הגיעה מרים לחיפה.");
  assert.equal(documented.film.includes("אולי"), false);
  assert.equal(documented.film.includes("קרוב לוודאי"), false);

  const probable = renderConfidence({
    key: "probable",
    locale: "he",
    claim: "המשפחה עברה באודסה.",
    source: "ויקינתונים",
    detail: "השם אודסה",
  });
  assert.equal(
    probable.report,
    "קרוב לוודאי שהמשפחה עברה באודסה. הרישומים מצביעים על השם אודסה, על פי ויקינתונים.",
  );
  assert.equal(probable.film, "קרוב לוודאי שהמשפחה עברה באודסה.");
  assert.equal(probable.label, "קרוב לוודאי");

  const tradition = renderConfidence({
    key: "tradition",
    locale: "he",
    claim: "נסעו ברכבת.",
    source: "המשפחה",
    documentedFollow: "הקו נפתח ב־1870.",
  });
  assert.equal(tradition.report.startsWith("כפי שמסופר במשפחה, נסעו ברכבת."), true);
  assert.match(tradition.report, /על פי המשפחה, הקו נפתח ב־1870\./);
  assert.equal(tradition.film, "במשפחה מספרים שנסעו ברכבת.");

  const guess = renderConfidence({
    key: "speculative",
    locale: "he",
    claim: "ירדו בנמל.",
    source: "אין תיעוד",
  });
  assert.equal(guess.report, "ייתכן שירדו בנמל. זה ניחוש סביר, ולא מתועד.");
  assert.equal(guess.film, "ייתכן שירדו בנמל.");
  assert.equal(guess.label, "ייתכן");
});

test("sensitive topics stay out of the film until someone includes them", () => {
  assert.equal(defaultIncludeInFilm("wars_and_violence"), false);
  assert.equal(defaultIncludeInFilm("disasters_and_disease"), false);
  assert.equal(defaultIncludeInFilm("other_side_of_mirror"), false);
  assert.equal(defaultIncludeInFilm("name_and_state"), true);
  assert.equal(defaultIncludeInFilm("what_people_did"), true);
  assert.deepEqual(SENSITIVE_TOPICS.length, 3);
});
