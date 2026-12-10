import {
  convertSearchConditionsToAdvancedSearchValues,
  restoreAdvancedSearchValues,
  type AdvancedSearchDraft,
  type AdvancedSearchValues,
} from "./search-form";
import { convertRequestToSearchConditions, type SearchLinkRequest } from "./search-link-request";

/** What the AI tool passes when it opens Advanced Search. */
export type AdvancedSearchLaunchContext = {
  searchLinkRequest: SearchLinkRequest;
};

/**
 * Returns null when the launch context holds no search link request. Its fields need no more checks,
 * because convertRequestToSearchConditions never fails on runtime input.
 */
export function findSearchLinkRequestInLaunchContext(launchContext: unknown): SearchLinkRequest | null {
  if (!isPlainObject(launchContext)) return null;
  const { searchLinkRequest } = launchContext;
  return isPlainObject(searchLinkRequest) ? searchLinkRequest : null;
}

/** A launch context with a search link request wins over the draft, because it is newer and explicit. */
export function chooseInitialAdvancedSearchValues(
  launchContext: unknown,
  draft: AdvancedSearchDraft | undefined,
): AdvancedSearchValues {
  const searchLinkRequest = findSearchLinkRequestInLaunchContext(launchContext);
  if (searchLinkRequest === null) return restoreAdvancedSearchValues(draft);
  return convertSearchConditionsToAdvancedSearchValues(convertRequestToSearchConditions(searchLinkRequest));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
