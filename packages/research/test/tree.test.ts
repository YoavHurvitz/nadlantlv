import assert from "node:assert/strict";
import test from "node:test";
import { ancestryOrigins, validateFamilyTree, type FamilyTree } from "../src/familytree.ts";

const tree: FamilyTree = {
  subject: "child",
  people: [
    {
      id: "child",
      given: "Noa",
      birth: { date: "1950", place: "Haifa" },
      father: "father",
      mother: "mother",
      living: true,
    },
    {
      id: "father",
      given: "Avi",
      birth: { date: "1920", place: "Odessa" },
      living: false,
      death: { date: "1990", place: "Haifa" },
    },
    {
      id: "mother",
      given: "Rivka",
      birth: { date: "1922", place: "Warsaw" },
      living: false,
    },
    {
      id: "stranger",
      given: "Or",
      birth: { date: "1910", place: "Cairo" },
    },
  ],
};

test("validation flags a death before birth and a disconnected person", () => {
  const broken: FamilyTree = {
    subject: "a",
    people: [
      {
        id: "a",
        birth: { date: "1900", place: "Jaffa" },
        death: { date: "1890" },
        father: "missing",
      },
      { id: "a", birth: { date: "1900", place: "Jaffa" } },
    ],
  };
  const result = validateFamilyTree(broken);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes("duplicate")));
  assert.ok(result.errors.some((error) => error.includes("dies before birth")));
  assert.ok(result.errors.some((error) => error.includes("missing")));
});

test("ancestry splits across the two parental birthplaces", () => {
  const result = validateFamilyTree(tree);
  assert.equal(result.ok, true);
  assert.ok(result.warnings.some((warning) => warning.includes("stranger")));
  const origins = ancestryOrigins(tree);
  const odessa = origins.find((row) => row.place === "Odessa");
  const warsaw = origins.find((row) => row.place === "Warsaw");
  assert.equal(odessa?.share, 0.5);
  assert.equal(warsaw?.share, 0.5);
});

test("a parent age outside 13-70 is a warning, not an error", () => {
  const odd: FamilyTree = {
    subject: "child",
    people: [
      { id: "child", birth: { date: "1950", place: "Haifa" }, father: "father" },
      { id: "father", birth: { date: "1945", place: "Haifa" } },
    ],
  };
  const result = validateFamilyTree(odd);
  assert.equal(result.ok, true);
  assert.ok(result.warnings.some((warning) => warning.includes("5 years older")));
});
