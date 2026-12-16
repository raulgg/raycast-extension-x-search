/** Where the AI tool sends the search it builds. */
export const SEARCH_DESTINATIONS = ["browser", "advanced-search", "link-in-reply"] as const;

export type SearchDestination = (typeof SEARCH_DESTINATIONS)[number];

/** The search destinations that open something. Link in reply only gives the search link in the reply. */
export type OpenableSearchDestination = Exclude<SearchDestination, "link-in-reply">;

export function isSearchDestination(value: unknown): value is SearchDestination {
  return SEARCH_DESTINATIONS.some((searchDestination) => searchDestination === value);
}
