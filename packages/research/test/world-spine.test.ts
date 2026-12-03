import assert from "node:assert/strict";
import test from "node:test";
import { isFreeCommonsLicense, researchTargets, worldEventsForTargets } from "../src/index.ts";

test("the spine follows the family's years and origins", () => {
  const odessa = researchTargets({
    subject: "p",
    people: [{ id: "p", birth: { date: "1900", place: "Odessa" } }],
  });
  const dates = worldEventsForTargets(odessa).map((event) => event.date);
  assert.ok(dates.includes("1881-03-13"));
  assert.ok(dates.includes("1903-04-19"));
  assert.equal(dates.includes("1941-06-01"), false);
  assert.equal(dates.includes("1948-12-16"), false);

  const yemen = researchTargets({
    subject: "p",
    people: [{ id: "p", birth: { date: "1935", place: "Aden" } }],
  });
  const yemenDates = worldEventsForTargets(yemen).map((event) => event.date);
  assert.ok(yemenDates.includes("1948-12-16"));
  assert.ok(yemenDates.includes("1939-05-17"));
  assert.equal(yemenDates.includes("1941-06-01"), false);
});

test("Commons credits keep free licenses only", () => {
  assert.equal(isFreeCommonsLicense("Public domain"), true);
  assert.equal(isFreeCommonsLicense("CC0 1.0"), true);
  assert.equal(isFreeCommonsLicense("CC BY-SA 4.0"), true);
  assert.equal(isFreeCommonsLicense("CC BY 4.0"), true);
  assert.equal(isFreeCommonsLicense("CC BY-NC 4.0"), false);
  assert.equal(isFreeCommonsLicense("CC BY-NC-SA 4.0"), false);
  assert.equal(isFreeCommonsLicense("CC BY-ND 2.0"), false);
  assert.equal(isFreeCommonsLicense(""), false);
});
