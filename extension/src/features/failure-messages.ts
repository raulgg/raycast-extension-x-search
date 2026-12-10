import { FILTER_MODES } from "./search-conditions";
import { RESULTS_TABS } from "./search-link";
import { type SearchProblem } from "./search-problems";

export const NOTHING_TO_SEARCH = "Add something to search";

export const SEARCH_LINK_DID_NOT_OPEN = "Could not open the search link";

export const NOT_A_WHOLE_NUMBER = "Use a whole number";

export const FROM_DATE_AFTER_TO_DATE = "From is after To";

/** The one sentence for each kind of search problem. A new kind without copy fails the build. */
export function describeSearchProblem(problem: SearchProblem): string {
  switch (problem.kind) {
    case "fromDateAfterToDate":
      return FROM_DATE_AFTER_TO_DATE;
    case "notWholeNumber":
      return NOT_A_WHOLE_NUMBER;
    case "notCalendarDay":
      return "Use a calendar day in YYYY-MM-DD format";
    case "unknownLanguage":
      return "Use a two-letter ISO 639-1 language code that X supports";
    case "unknownFilterMode":
      return `Use ${joinAsAlternatives(FILTER_MODES)}`;
    case "unknownResultsTab":
      return `Use ${joinAsAlternatives(RESULTS_TABS)}`;
  }
}

const ALTERNATIVES_FORMAT = new Intl.ListFormat("en", { type: "disjunction" });

/** Joins values with commas and a final "or", such as "include, only, or exclude". */
function joinAsAlternatives(values: readonly string[]): string {
  return ALTERNATIVES_FORMAT.format(values);
}
