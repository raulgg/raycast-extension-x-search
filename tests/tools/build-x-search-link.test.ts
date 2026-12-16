import { expect, test, vi } from "vitest";
import { openAdvancedSearch } from "@/lib/open-advanced-search";
import { openSearchLink } from "@/lib/open-search-link";
import { readPreferredTab } from "@/lib/preferences";
import fulfillSearchLinkRequest, { confirmation } from "@/tools/build-x-search-link";

vi.mock("@/lib/open-advanced-search", () => ({
  openAdvancedSearch: vi.fn(),
}));

vi.mock("@/lib/open-search-link", () => ({
  openSearchLink: vi.fn(),
}));

vi.mock("@/lib/preferences", () => ({
  readPreferredTab: vi.fn(),
}));

test.each([
  {
    destinationOutcome: "opened-browser",
    request: { fromAccounts: ["nasa"] },
    hasOpenedSearchLink: true,
    hasOpenedAdvancedSearch: true,
    searchLinkCalls: 1,
    advancedSearchCalls: 0,
  },
  {
    destinationOutcome: "failed-to-open-browser",
    request: { fromAccounts: ["nasa"], requestedDestination: "browser" as const },
    hasOpenedSearchLink: false,
    hasOpenedAdvancedSearch: true,
    searchLinkCalls: 1,
    advancedSearchCalls: 0,
  },
  {
    destinationOutcome: "opened-advanced-search",
    request: { fromAccounts: ["nasa"], requestedDestination: "advanced-search" as const },
    hasOpenedSearchLink: true,
    hasOpenedAdvancedSearch: true,
    searchLinkCalls: 0,
    advancedSearchCalls: 1,
  },
  {
    destinationOutcome: "failed-to-open-advanced-search",
    request: { fromAccounts: ["nasa"], requestedDestination: "advanced-search" as const },
    hasOpenedSearchLink: true,
    hasOpenedAdvancedSearch: false,
    searchLinkCalls: 0,
    advancedSearchCalls: 1,
  },
  {
    destinationOutcome: "link-in-reply",
    request: { fromAccounts: ["nasa"], requestedDestination: "link-in-reply" as const },
    hasOpenedSearchLink: true,
    hasOpenedAdvancedSearch: true,
    searchLinkCalls: 0,
    advancedSearchCalls: 0,
  },
])(
  "reports $destinationOutcome and keeps the search link and search query",
  async ({
    destinationOutcome,
    request,
    hasOpenedSearchLink,
    hasOpenedAdvancedSearch,
    searchLinkCalls,
    advancedSearchCalls,
  }) => {
    vi.mocked(readPreferredTab).mockReturnValue("top");
    vi.mocked(openSearchLink).mockResolvedValue(hasOpenedSearchLink);
    vi.mocked(openAdvancedSearch).mockResolvedValue(hasOpenedAdvancedSearch);
    const searchLink = "https://x.com/search?q=from%3Anasa&src=typed_query&f=top";

    const report = await fulfillSearchLinkRequest(request);

    expect(report).toEqual({ searchQuery: "from:nasa", searchLink, destinationOutcome });
    expect(openSearchLink).toHaveBeenCalledTimes(searchLinkCalls);
    if (searchLinkCalls === 1) expect(openSearchLink).toHaveBeenCalledWith(searchLink);
    expect(openAdvancedSearch).toHaveBeenCalledTimes(advancedSearchCalls);
    if (advancedSearchCalls === 1) expect(openAdvancedSearch).toHaveBeenCalledWith({ searchLinkRequest: request });
  },
);

test("asks only before opening a search in the preferred browser", async () => {
  vi.mocked(readPreferredTab).mockReturnValue("top");
  vi.mocked(openSearchLink).mockResolvedValue(true);
  vi.mocked(openAdvancedSearch).mockResolvedValue(true);

  const omittedDestinationConfirmation = await confirmation({ fromAccounts: ["nasa"] });
  const browserConfirmation = await confirmation({ fromAccounts: ["nasa"], requestedDestination: "browser" });
  const advancedSearchConfirmation = await confirmation({
    fromAccounts: ["nasa"],
    requestedDestination: "advanced-search",
  });
  const linkInReplyConfirmation = await confirmation({
    fromAccounts: ["nasa"],
    requestedDestination: "link-in-reply",
  });

  expect(omittedDestinationConfirmation).toMatchObject({ info: [{ value: "from:nasa" }, { value: "Top" }] });
  expect(browserConfirmation).toMatchObject({ info: [{ value: "from:nasa" }, { value: "Top" }] });
  expect(advancedSearchConfirmation).toBeUndefined();
  expect(linkInReplyConfirmation).toBeUndefined();
  expect(openSearchLink).not.toHaveBeenCalled();
  expect(openAdvancedSearch).not.toHaveBeenCalled();
});

test("does not open a search when the request is invalid", async () => {
  vi.mocked(readPreferredTab).mockReturnValue("top");
  vi.mocked(openSearchLink).mockResolvedValue(true);
  vi.mocked(openAdvancedSearch).mockResolvedValue(true);
  const request = { fromAccounts: ["nasa"], fromDate: "tomorrow" };

  const confirmationResult = await confirmation(request);
  const opening = fulfillSearchLinkRequest(request);

  await expect(opening).rejects.toThrow();
  expect(confirmationResult).toBeUndefined();
  expect(openSearchLink).not.toHaveBeenCalled();
  expect(openAdvancedSearch).not.toHaveBeenCalled();
});
