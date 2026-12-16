import { type Tool } from "@raycast/api";
import { describeSearchProblemWithField, NO_SEARCH_CONDITIONS_IN_REQUEST } from "../features/failure-messages";
import { type OpenableSearchDestination, type SearchDestination } from "../features/search-destination";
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
type SearchLinkReport = BuiltSearch & { openedDestination: OpenableSearchDestination | null };

/** A search that builds, with the results tab and the search destination the request resolves to. */
type ResolvedSearch = { builtSearch: BuiltSearch; resultsTab: ResultsTab; searchDestination: SearchDestination };

/** A resolved search, or the copy that tells Raycast AI what to fix. */
type SearchBuildResult = ResolvedSearch | { failureMessage: string };

const OPEN_SEARCH_QUESTION = "Open this search on x.com?";

/**
 * Turn a description of the posts you want into an X search query and a search link, then open it on x.com, open Advanced Search with the search filled in, or give only the search link.
 * Most requests name only search conditions: leave requestedResultsTab, requestedLanguage, and requestedDestination out unless the request names a results tab, a language, or where the search goes.
 * openedDestination is the search destination that opened, or null when nothing opened. It doesn't read posts.
 */
export default async function fulfillSearchLinkRequest(request: SearchLinkRequest): Promise<SearchLinkReport> {
  const { builtSearch, searchDestination } = buildRequestedSearchOrThrow(request);
  const openedDestination = await sendSearchToDestination(builtSearch, searchDestination, request);
  return { ...builtSearch, openedDestination };
}

/**
 * Asks only before opening a search that builds in the preferred browser, so search problems reach Raycast AI as a failed tool call.
 * Advanced Search opens without asking, because the extension user still chooses whether to search. Link in reply opens nothing, so it asks nothing.
 * Raycast's tool permissions decide whether the card shows.
 */
export const confirmation: Tool.Confirmation<SearchLinkRequest> = async (request) => {
  const searchBuildResult = buildRequestedSearch(request);
  if ("failureMessage" in searchBuildResult) return undefined;
  if (searchBuildResult.searchDestination !== "browser") return undefined;
  return {
    message: OPEN_SEARCH_QUESTION,
    info: [
      { name: "Search Query", value: searchBuildResult.builtSearch.searchQuery },
      { name: "Results Tab", value: RESULTS_TAB_TITLES[searchBuildResult.resultsTab] },
    ],
  };
};

/** Sends the search to its search destination. Returns the search destination that opened, or null when nothing opened, as for Link in reply. */
async function sendSearchToDestination(
  builtSearch: BuiltSearch,
  searchDestination: SearchDestination,
  request: SearchLinkRequest,
): Promise<OpenableSearchDestination | null> {
  switch (searchDestination) {
    case "browser": {
      const hasOpenedSearchLink = await openSearchLink(builtSearch.searchLink);
      return hasOpenedSearchLink ? "browser" : null;
    }
    case "advanced-search": {
      const hasOpenedAdvancedSearch = await openAdvancedSearch({ searchLinkRequest: request });
      return hasOpenedAdvancedSearch ? "advanced-search" : null;
    }
    case "link-in-reply":
      return null;
  }
}

/** Converts the request, finds its search problems, writes the search query, builds the search link, and resolves the search destination. */
function buildRequestedSearch(request: SearchLinkRequest): SearchBuildResult {
  const conditions = convertRequestToSearchConditions(request);
  const problems = [...findProblemsInSearchLinkRequest(request), ...findProblemsInSearchConditions(conditions)];
  if (problems.length > 0) return { failureMessage: describeSearchProblemsForRaycastAi(problems) };
  const resultsTab = request.requestedResultsTab ?? readPreferredTab();
  const builtSearch = buildSearch(writeSearchQuery(conditions), resultsTab);
  if (builtSearch === null) return { failureMessage: NO_SEARCH_CONDITIONS_IN_REQUEST };
  const searchDestination = request.requestedDestination ?? "browser";
  return { builtSearch, resultsTab, searchDestination };
}

/** Joins every search problem into one message, so Raycast AI can fix them all in one retry. */
function describeSearchProblemsForRaycastAi(problems: SearchProblem[]): string {
  return problems.map(describeSearchProblemWithField).join("; ");
}

/** Throws the failure copy, so Raycast AI gets a failed tool call it can fix and retry. */
function buildRequestedSearchOrThrow(request: SearchLinkRequest): ResolvedSearch {
  const searchBuildResult = buildRequestedSearch(request);
  if ("failureMessage" in searchBuildResult) throw new Error(searchBuildResult.failureMessage);
  return searchBuildResult;
}
