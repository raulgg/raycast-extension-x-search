import { expect, test } from "vitest";
import { describeSearchProblemWithField } from "@/features/failure-messages";
import { type SearchProblem } from "@/features/search-problems";

test.each<{ problem: SearchProblem; field: string }>([
  { problem: { kind: "fromDateAfterToDate" }, field: "fromDate" },
  { problem: { kind: "notWholeNumber", field: "minLikes" }, field: "minLikes" },
  { problem: { kind: "notCalendarDay", field: "toDate" }, field: "toDate" },
  { problem: { kind: "notPickableCalendarDay", field: "fromDate" }, field: "fromDate" },
  { problem: { kind: "unknownLanguage" }, field: "requestedLanguage" },
  { problem: { kind: "unknownFilterMode", field: "links" }, field: "links" },
  { problem: { kind: "unknownResultsTab" }, field: "requestedResultsTab" },
  { problem: { kind: "unknownSearchDestination" }, field: "requestedDestination" },
])("starts the description of $problem.kind with the request field $field", ({ problem, field }) => {
  const description = describeSearchProblemWithField(problem);

  expect(description.startsWith(`${field}: `)).toBe(true);
});
