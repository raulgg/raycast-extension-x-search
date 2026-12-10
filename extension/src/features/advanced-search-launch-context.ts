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
function findSearchLinkRequestInLaunchContext(launchContext: unknown): SearchLinkRequest | null {
  if (!isPlainObject(launchContext)) return null;
  const { searchLinkRequest } = launchContext;
  return isPlainObject(searchLinkRequest) ? searchLinkRequest : null;
}

/**
 * The draft wins over the launch context: Raycast passes a draft only when the extension user opens it,
 * and it holds their edits to any search link request the form started from.
 */
export function chooseInitialAdvancedSearchValues(
  launchContext: unknown,
  draft: AdvancedSearchDraft | undefined,
): AdvancedSearchValues {
  if (draft !== undefined) return restoreAdvancedSearchValues(draft);
  const searchLinkRequest = findSearchLinkRequestInLaunchContext(launchContext);
  if (searchLinkRequest === null) return restoreAdvancedSearchValues();
  return convertSearchConditionsToAdvancedSearchValues(convertRequestToSearchConditions(searchLinkRequest));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
