import assert from "node:assert/strict";
import test from "node:test";

import { journeyFormToFamilyTree, journeyFormToRows, parseJourneyForm } from "@fj/db/form";
import type { DossierClaim } from "@fj/research";

import { assembleFamilyView } from "../src/lib/family-atlas.ts";

test("a real family's route, claims, and unsourced gaps stay apart from the demo", () => {
  const parsed = parseJourneyForm({
    preferredLang: "he",
    person: { given: "מרים", surname: "אברמוביץ" },
    places: [
      { place: "אודסה", year: 1924, kind: "origin" },
      { place: "חיפה", year: 1950, kind: "arrival" },
    ],
    oralHistory: "נסעו ברכבת.",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const familyId = "11111111-1111-4111-8111-111111111111";
  const rows = journeyFormToRows(familyId, parsed.value);
  const tree = journeyFormToFamilyTree(parsed.value);
  const sourced: DossierClaim = {
    id: "c-odessa",
    place: "אודסה",
    topic: "place",
    confidence: "probable",
    text: { he: "אודסה היא עיר נמל.", en: "Odesa is a port city." },
    sources: ["https://www.wikidata.org/wiki/Q1874"],
  };
  const gap: DossierClaim = {
    id: "c-gap",
    place: "אודסה",
    topic: "gap",
    confidence: "speculative",
    text: { he: "אין מקור.", en: "No source." },
    sources: [],
  };
  const oral: DossierClaim = {
    id: "c-oral-1",
    place: "אודסה",
    topic: "oral",
    confidence: "tradition",
    text: { he: "נסעו ברכבת.", en: "נסעו ברכבת." },
    sources: ["oral history, kept on this machine"],
  };
  const war: DossierClaim = {
    id: "c-war",
    place: "אודסה",
    topic: "wars_and_violence",
    confidence: "documented",
    text: { he: "העיר הייתה בחזית.", en: "The city was on a front." },
    sources: ["https://example.test/odessa"],
  };
  const view = assembleFamilyView({
    familyId,
    tree,
    stops: rows.journeyStops,
    status: "succeeded",
    passes: [],
    dossier: {
      places: [],
      claims: [sourced, gap, war, oral],
      world: [],
      images: [],
      openQuestions: [],
      queries: [],
      warnings: [],
    },
    storyboard: null,
    consultedAt: "2026-12-03",
    prefs: { include: {}, corrections: {} },
    progress: { done: 2, total: 2, place: null },
    storyLang: "he",
  });

  assert.equal(view.person.he.includes("לריסה"), false);
  assert.equal(view.stops.length, 2);
  assert.equal(view.route.length > 2, true);
  assert.ok(view.routePath);
  assert.equal(
    view.claims.some((claim) => claim.id === "c-odessa"),
    true,
  );
  assert.equal(
    view.claims.some((claim) => claim.id === "c-gap"),
    false,
  );
  assert.equal(
    view.openQuestions.some((question) => question.text.he.includes("אודסה")),
    true,
  );
  const sensitive = view.claims.find((claim) => claim.id === "c-war");
  assert.equal(sensitive?.includeInFilm, false);
  assert.equal(sensitive?.sensitive, true);
  assert.equal(
    view.claims.some((claim) => claim.oral),
    true,
  );
});
