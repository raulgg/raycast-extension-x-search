import { type Tool } from "@raycast/api";
import { describeSearchProblemWithField, NO_SEARCH_CONDITIONS_IN_REQUEST } from "../features/failure-messages";
import { chooseSearchDestination, type SearchDestination } from "../features/search-destination";
import { buildSearch, RESULTS_TAB_TITLES, type BuiltSearch, type ResultsTab } from "../features/search-link";
import {
  convertRequestToSearchConditions,
  findProblemsInSearchLinkRequest,
  type SearchLinkRequest,
} from "../features/search-link-request";
import { findProblemsInSearchConditions, type SearchProblem } from "../features/search-problems";
import { writeSearchQuery } from "../features/search-query";
import { openAdvancedSearch } from "../lib/open-advanced-search";
import { openSearchLink } from "../lib/open-search-link";
import { readPreferredTab } from "../lib/preferences";

/** What the AI tool reports to Raycast AI: the built search, and the search destination that opened, or null when nothing opened. */
type SearchLinkReport = BuiltSearch & { openedDestination: SearchDestination | null };

/** A built search and its results tab, or the copy that tells Raycast AI what to fix. */
type SearchBuildResult = { builtSearch: BuiltSearch; resultsTab: ResultsTab } | { failureMessage: string };

const OPEN_SEARCH_QUESTION = "Open this search on x.com?";

/**
 * Turn a description of the posts you want into an X search query and a search link, then open it on x.com, or open Advanced Search with the search filled in.
 * Most requests name only search conditions: leave requestedResultsTab, requestedLanguage, and requestedDestination out unless the request names a results tab, a language, or where the search goes.
 * openedDestination is the search destination that opened, or null when nothing opened. It doesn't read posts.
 */
export default async function fulfillSearchLinkRequest(request: SearchLinkRequest): Promise<SearchLinkReport> {
  const builtSearch = buildRequestedSearchOrThrow(request);
  const openedDestination = await sendSearchToDestination(builtSearch, request);
  return { ...builtSearch, openedDestination };
}

/**
 * Asks only before opening a search that builds in the Preferred Browser, so search problems reach Raycast AI as a failed tool call.
 * Advanced Search opens without asking, because the extension user still chooses whether to search. Raycast's tool permissions decide whether the card shows.
 */
export const confirmation: Tool.Confirmation<SearchLinkRequest> = async (request) => {
  if (chooseSearchDestination(request) !== "browser") return undefined;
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

/** Opens the search in its search destination. Returns the search destination that opened, or null when nothing opened. */
async function sendSearchToDestination(
  builtSearch: BuiltSearch,
  request: SearchLinkRequest,
): Promise<SearchDestination | null> {
  switch (chooseSearchDestination(request)) {
    case "browser": {
      const hasOpenedSearchLink = await openSearchLink(builtSearch.searchLink);
      return hasOpenedSearchLink ? "browser" : null;
    }
    case "advanced-search": {
      const hasOpenedAdvancedSearch = await openAdvancedSearch({ searchLinkRequest: request });
      return hasOpenedAdvancedSearch ? "advanced-search" : null;
    }
  }
}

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
