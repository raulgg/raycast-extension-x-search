import { expect, test } from "vitest";
import { buildSearchConditions } from "../search-conditions";
import { findProblemsInSearchConditions } from "@/features/search-problems";

test("finds a From day after the To day", () => {
  const conditions = buildSearchConditions({ fromDate: new Date(2026, 1, 2), toDate: new Date(2026, 0, 2) });

  const problems = findProblemsInSearchConditions(conditions);

  expect(problems).toEqual([{ kind: "fromDateAfterToDate" }]);
});

test.each([
  { name: "a From day without a To day", fromDate: new Date(2026, 0, 2), toDate: null },
  { name: "a To day without a From day", fromDate: null, toDate: new Date(2026, 0, 2) },
  { name: "a From day before the To day", fromDate: new Date(2026, 0, 2), toDate: new Date(2026, 1, 2) },
  {
    name: "a From day on the same calendar day as the To day",
    fromDate: new Date(2026, 0, 2),
    toDate: new Date(2026, 0, 2),
  },
])("finds no search problem for $name", ({ fromDate, toDate }) => {
  const conditions = buildSearchConditions({ fromDate, toDate });

  const problems = findProblemsInSearchConditions(conditions);

  expect(problems).toEqual([]);
});
