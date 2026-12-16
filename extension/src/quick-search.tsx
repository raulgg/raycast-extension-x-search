import { showHUD, showToast, Toast, type LaunchProps } from "@raycast/api";
import { NOTHING_TO_SEARCH, SEARCH_LINK_DID_NOT_OPEN } from "./features/failure-messages";
import { resolveQuickSearchQuery } from "./features/quick-search-query";
import { buildSearchLink } from "./features/search-link";
import { openSearchLink } from "./lib/open-search-link";
import { readPreferredTab } from "./lib/preferences";

export default async function QuickSearchCommand(props: LaunchProps<{ arguments: Arguments.QuickSearch }>) {
  const searchQuery = resolveQuickSearchQuery(props.fallbackText, props.arguments.query);
  const searchLink = buildSearchLink(searchQuery, readPreferredTab());
  if (searchLink === null) {
    await showToast({ style: Toast.Style.Failure, title: NOTHING_TO_SEARCH });
    return;
  }
  const hasOpened = await openSearchLink(searchLink);
  if (!hasOpened) {
    await showHUD(SEARCH_LINK_DID_NOT_OPEN);
  }
}
