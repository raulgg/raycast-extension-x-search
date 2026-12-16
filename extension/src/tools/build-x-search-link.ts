import { type Tool } from "@raycast/api";
import { describeSearchProblemWithField, NO_SEARCH_CONDITIONS_IN_REQUEST } from "../features/failure-messages";
import { buildSearch, RESULTS_TAB_TITLES, type BuiltSearch, type ResultsTab } from "../features/search-link";
import {
  convertRequestToSearchConditions,
  findProblemsInSearchLinkRequest,
  type SearchLinkRequest,
} from "../features/search-link-request";
import { findProblemsInSearchConditions, type SearchProblem } from "../features/search-problems";
import { writeSearchQuery } from "../features/search-query";
import { openSearchLink } from "../lib/open-search-link";
import { readPreferredTab } from "../lib/preferences";

/** What the AI tool reports to Raycast AI: the built search, and whether it opened on x.com. */
type BuiltSearchReport = BuiltSearch & { hasOpened: boolean };

/** A built search and its results tab, or the copy that tells Raycast AI what to fix. */
type SearchBuildResult = { builtSearch: BuiltSearch; resultsTab: ResultsTab } | { failureMessage: string };

const OPEN_SEARCH_QUESTION = "Open this search on x.com?";

/**
 * Turn a description of the posts you want into an X search query and a search link, then open it on x.com.
 * Most requests name only search conditions: leave requestedResultsTab and requestedLanguage out unless the request names a results tab or a language.
 * hasOpened is true only when the search opened. It doesn't read posts.
 */
export default async function buildAndOpenRequestedSearch(request: SearchLinkRequest): Promise<BuiltSearchReport> {
  const builtSearch = buildRequestedSearchOrThrow(request);
  const hasOpened = await openSearchLink(builtSearch.searchLink);
  return { ...builtSearch, hasOpened };
}

/** Asks only for a search that builds, so search problems reach Raycast AI as a failed tool call. Raycast's tool permissions decide whether the card shows. */
export const confirmation: Tool.Confirmation<SearchLinkRequest> = async (request) => {
  const searchBuildResult = buildRequestedSearch(request);
  if ("failureMessage" in searchBuildResult) return undefined;
  return {
    message: OPEN_SEARCH_QUESTION,
    info: [
      { name: "Search Query", value: searchBuildResult.builtSearch.searchQuery },
      { name: "Results Tab", value: RESULTS_TAB_TITLES[searchBuildResult.resultsTab] },
    ],
  };
};

/** Converts the request, finds its search problems, writes the search query, and builds the search link. */
function buildRequestedSearch(request: SearchLinkRequest): SearchBuildResult {
  const conditions = convertRequestToSearchConditions(request);
  const problems = [...findProblemsInSearchLinkRequest(request), ...findProblemsInSearchConditions(conditions)];
  if (problems.length > 0) return { failureMessage: describeSearchProblemsForRaycastAi(problems) };
  const resultsTab = request.requestedResultsTab ?? readPreferredTab();
  const builtSearch = buildSearch(writeSearchQuery(conditions), resultsTab);
  if (builtSearch === null) return { failureMessage: NO_SEARCH_CONDITIONS_IN_REQUEST };
  return { builtSearch, resultsTab };
}

/** Joins every search problem into one message, so Raycast AI can fix them all in one retry. */
function describeSearchProblemsForRaycastAi(problems: SearchProblem[]): string {
  return problems.map(describeSearchProblemWithField).join("; ");
}

/** Throws the failure copy, so Raycast AI gets a failed tool call it can fix and retry. */
function buildRequestedSearchOrThrow(request: SearchLinkRequest): BuiltSearch {
  const searchBuildResult = buildRequestedSearch(request);
  if ("failureMessage" in searchBuildResult) throw new Error(searchBuildResult.failureMessage);
  return searchBuildResult.builtSearch;
}
