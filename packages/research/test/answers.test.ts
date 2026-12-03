import assert from "node:assert/strict";
import test from "node:test";
import {
  claimsFromAnswers,
  confidenceFor,
  foldAnswersIntoTree,
  mergeAnswerTargets,
  parseFamilyAnswers,
  type FamilyAnswer,
} from "../src/answers.ts";
import { queriesForTarget, type FamilyTree } from "../src/familytree.ts";
import { claimsForStory } from "../src/target-pass.ts";

const tree: FamilyTree = {
  subject: "p0",
  people: [
    {
      id: "p0",
      given: "מרים",
      surname: "כהן",
      birth: { date: "1970", place: "חרקוב" },
      living: true,
    },
  ],
};

function answer(patch: Partial<FamilyAnswer> & Pick<FamilyAnswer, "questionKey">): FamilyAnswer {
  return {
    id: patch.id ?? "a1",
    questionKey: patch.questionKey,
    personIds: patch.personIds ?? ["p0"],
    stopId: patch.stopId ?? "חרקוב",
    placeId: patch.placeId ?? "חרקוב",
    text: patch.text,
    chips: patch.chips,
    skipped: patch.skipped ?? false,
    lang: patch.lang ?? "he",
    source: patch.source ?? "buyer",
    createdAt: "2026-12-03T00:00:00.000Z",
    sources: patch.sources,
    includeInFilm: patch.includeInFilm,
    year: patch.year ?? 1991,
  };
}

test("a family sentence is tradition, linked to the person and the stop, and stays out of the query", () => {
  const livelihood = answer({
    questionKey: "q3_what_people_did",
    text: "מרים כהן עבדה במכון",
    chips: ["מלאכה"],
  });
  assert.equal(confidenceFor(livelihood), "tradition");
  const withAnswers: FamilyTree = { ...tree, answers: [livelihood] };
  const claim = claimsFromAnswers(withAnswers)[0];
  assert.equal(claim?.confidence, "tradition");
  assert.equal(claim?.topic, "what_people_did");
  assert.deepEqual(claim?.people, ["p0"]);
  assert.equal(claim?.stopId, "חרקוב");
  assert.match(claim?.text.he ?? "", /מרים כהן/);
  const { targets } = mergeAnswerTargets(withAnswers, ["מרים", "כהן"]);
  const queries = targets.flatMap(queriesForTarget);
  for (const query of queries) {
    assert.equal(/מרים|כהן/.test(query), false, query);
    assert.match(query, /חרקוב/);
    assert.equal(query.includes("עבדה"), false);
  }
  assert.ok(queries.some((query) => query.includes("local economy")));
  assert.equal(claimsForStory(claimsFromAnswers(withAnswers)).length, 0);
});

test("a sourced research note is documented, and a sensitive one stays out of the film", () => {
  const sourced = answer({
    id: "a-src",
    questionKey: "q8_laws_and_institutions",
    text: "אזרחות אחרי העלייה",
    source: "research",
    sources: ["https://example.com/citizenship"],
  });
  assert.equal(confidenceFor(sourced), "documented");
  const war = answer({
    id: "a-war",
    questionKey: "q4_wars_and_violence",
    text: "הגיעה מלחמה",
    source: "research",
    sources: ["https://example.com/war"],
    includeInFilm: false,
  });
  const claims = claimsFromAnswers({ ...tree, answers: [sourced, war] });
  const film = claimsForStory(claims);
  assert.equal(film.length, 1);
  assert.equal(film[0]?.questionKey, "q8_laws_and_institutions");
});

test("a skip invents nothing, and the suitcase stays oral history", () => {
  const skipped = parseFamilyAnswers([
    {
      questionKey: "q7_disasters_and_disease",
      skipped: true,
      lang: "he",
      source: "buyer",
      text: "שרפה",
    },
  ]);
  assert.equal(skipped.ok, false);
  const clean = parseFamilyAnswers([
    {
      id: "skip-1",
      questionKey: "q7_disasters_and_disease",
      skipped: true,
      lang: "he",
      source: "grandparent",
    },
    {
      id: "trunk-1",
      questionKey: "oral_history_trunk",
      text: "מזוודה אחת ותצלום",
      lang: "he",
      source: "grandparent",
      personIds: ["p0"],
    },
  ]);
  assert.equal(clean.ok, true);
  if (!clean.ok) return;
  const folded = foldAnswersIntoTree({ ...tree, answers: clean.value });
  assert.equal(claimsFromAnswers(folded).length, 0);
  assert.equal(folded.oral_history?.[0]?.text, "מזוודה אחת ותצלום");
  assert.deepEqual(folded.oral_history?.[0]?.about, ["p0"]);
  const again = foldAnswersIntoTree(folded);
  assert.equal(again.oral_history?.length, 1);
});

test("a register place is researched and is not added as a home", () => {
  const folded = foldAnswersIntoTree({
    ...tree,
    answers: [
      answer({
        questionKey: "q10_register_implications",
        placeId: "אשדוד",
        year: 1991,
        text: "נרשמו באשדוד, השנה בלבד",
      }),
    ],
  });
  assert.equal(folded.people[0]?.registry?.locality, "אשדוד");
  assert.equal(
    folded.people[0]?.residences?.some((residence) => residence.place === "אשדוד"),
    undefined,
  );
  const { targets } = mergeAnswerTargets(folded, ["מרים", "כהן"]);
  assert.ok(targets.some((target) => target.place === "אשדוד"));
  const queries = targets.flatMap(queriesForTarget);
  assert.ok(queries.some((query) => query.includes("אשדוד") && query.includes("civil register")));
  assert.equal(
    queries.some((query) => query.includes("מרים")),
    false,
  );
});

test("a place label that is a person's name is withheld from queries", () => {
  const named: FamilyTree = {
    ...tree,
    answers: [
      answer({
        questionKey: "q9_what_is_still_there",
        placeId: "מרים",
        text: "העוגה",
      }),
    ],
  };
  const { targets, withheld } = mergeAnswerTargets(named, ["מרים", "כהן"]);
  assert.equal(withheld, 1);
  assert.equal(
    targets.some((target) => target.place === "מרים"),
    false,
  );
});
