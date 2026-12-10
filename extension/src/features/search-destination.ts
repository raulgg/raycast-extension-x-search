import { type SearchLinkRequest } from "./search-link-request";

/** Where the AI tool sends the search it builds. */
export const SEARCH_DESTINATIONS = ["browser", "advanced-search"] as const;

export type SearchDestination = (typeof SEARCH_DESTINATIONS)[number];

export function isSearchDestination(value: unknown): value is SearchDestination {
  return SEARCH_DESTINATIONS.some((destination) => destination === value);
}

/** The search destination the request names, or "browser" when it names none it can be sent to. */
export function chooseSearchDestination(request: SearchLinkRequest): SearchDestination {
  return isSearchDestination(request.requestedDestination) ? request.requestedDestination : "browser";
}
