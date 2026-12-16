import { expect, test } from "vitest";
import {
  chooseAdvancedSearchResultsTab,
  chooseInitialAdvancedSearchValues,
  type AdvancedSearchLaunchContext,
} from "@/features/advanced-search-launch-context";
import { convertFormToSearchConditions } from "@/features/search-form";
import { buildSearch, type PreferredTab, type ResultsTab } from "@/features/search-link";
import { writeSearchQuery } from "@/features/search-query";

test("fills Advanced Search from the search link request in the launch context", () => {
  const launchContext: AdvancedSearchLaunchContext = {
    searchLinkRequest: {
      allWords: ["launch", "AI"],
      fromAccounts: ["raycast,vercel"],
      requestedLanguage: "en",
      replies: "exclude",
      minLikes: 100,
      fromDate: "2026-11-01",
      requestedResultsTab: "latest",
    },
  };

  const values = chooseInitialAdvancedSearchValues(launchContext, undefined);
  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(values).toEqual({
    allWords: "launch AI",
    exactPhrase: "",
    anyWords: "",
    noneWords: "",
    hashtags: "",
    language: "en",
    fromAccounts: "raycast vercel",
    toAccounts: "",
    mentionedAccounts: "",
    replies: "exclude",
    links: "include",
    minReplies: "",
    minLikes: "100",
    minReposts: "",
    fromDate: new Date(2026, 10, 1),
    toDate: null,
  });
  expect(searchQuery).toBe(
    "launch AI (from:raycast OR from:vercel) min_faves:100 lang:en since:2026-11-01 -filter:replies",
  );
});

test("keeps the extension user's edits in the draft over the launch context it started from", () => {
  const launchContext: AdvancedSearchLaunchContext = { searchLinkRequest: { allWords: ["cats"] } };
  const draft = { allWords: "cats kittens", minLikes: "10" };

  const values = chooseInitialAdvancedSearchValues(launchContext, draft);
  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe("cats kittens min_faves:10");
});

test.each<[string, unknown]>([
  ["no launch context", undefined],
  ["a launch context that is null", null],
  ["a launch context that is text", "cats"],
  ["a launch context that is a list", [{ allWords: ["cats"] }]],
  ["an empty launch context", {}],
  ["a launch context without a search link request", { allWords: ["cats"] }],
  ["a search link request that is null", { searchLinkRequest: null }],
  ["a search link request that is text", { searchLinkRequest: "cats" }],
  ["a search link request that is a list", { searchLinkRequest: ["cats"] }],
])("starts Advanced Search empty with %s and no draft", (_name, launchContext) => {
  const values = chooseInitialAdvancedSearchValues(launchContext, undefined);
  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe("");
});

test("fills Advanced Search from the draft when there is no launch context", () => {
  const draft = { exactPhrase: "happy hour", replies: "only" };

  const values = chooseInitialAdvancedSearchValues(undefined, draft);
  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe('"happy hour" filter:replies');
});

test.each<{ requestedResultsTab: ResultsTab; preferredTab: PreferredTab; searchLink: string }>([
  {
    requestedResultsTab: "top",
    preferredTab: "latest",
    searchLink: "https://x.com/search?q=NASA&src=typed_query&f=top",
  },
  {
    requestedResultsTab: "latest",
    preferredTab: "top",
    searchLink: "https://x.com/search?q=NASA&src=typed_query&f=live",
  },
  {
    requestedResultsTab: "people",
    preferredTab: "top",
    searchLink: "https://x.com/search?q=NASA&src=typed_query&f=user",
  },
  {
    requestedResultsTab: "media",
    preferredTab: "latest",
    searchLink: "https://x.com/search?q=NASA&src=typed_query&f=media",
  },
  {
    requestedResultsTab: "lists",
    preferredTab: "top",
    searchLink: "https://x.com/search?q=NASA&src=typed_query&f=list",
  },
])(
  "opens NASA on the $requestedResultsTab results tab instead of the preferred tab $preferredTab",
  ({ requestedResultsTab, preferredTab, searchLink }) => {
    const launchContext: AdvancedSearchLaunchContext = {
      searchLinkRequest: { allWords: ["NASA"], requestedResultsTab },
    };

    const values = chooseInitialAdvancedSearchValues(launchContext, undefined);
    const resultsTab = chooseAdvancedSearchResultsTab(launchContext, preferredTab);
    const builtSearch = buildSearch(writeSearchQuery(convertFormToSearchConditions(values)), resultsTab);

    expect(builtSearch).toEqual({ searchQuery: "NASA", searchLink });
  },
);

test.each<{ name: string; launchContext: unknown }>([
  {
    name: "a search link request without a results tab",
    launchContext: { searchLinkRequest: { allWords: ["NASA"] } },
  },
  {
    name: "an unknown results tab",
    launchContext: { searchLinkRequest: { allWords: ["NASA"], requestedResultsTab: "for-you" } },
  },
  {
    name: "a results tab sent as null",
    launchContext: { searchLinkRequest: { allWords: ["NASA"], requestedResultsTab: null } },
  },
])("opens NASA on the preferred Latest results tab with $name", ({ launchContext }) => {
  const values = chooseInitialAdvancedSearchValues(launchContext, undefined);
  const resultsTab = chooseAdvancedSearchResultsTab(launchContext, "latest");
  const builtSearch = buildSearch(writeSearchQuery(convertFormToSearchConditions(values)), resultsTab);

  expect(builtSearch).toEqual({
    searchQuery: "NASA",
    searchLink: "https://x.com/search?q=NASA&src=typed_query&f=live",
  });
});

test.each<[string, unknown]>([
  ["no launch context", undefined],
  ["a launch context that is text", "people"],
])("uses the preferred Latest results tab with %s", (_name, launchContext) => {
  const values = chooseInitialAdvancedSearchValues(launchContext, undefined);
  const resultsTab = chooseAdvancedSearchResultsTab(launchContext, "latest");
  const builtSearch = buildSearch(writeSearchQuery(convertFormToSearchConditions(values)), resultsTab);

  expect(resultsTab).toBe("latest");
  expect(builtSearch).toBeNull();
});

test("keeps a draft's search conditions and still opens the results tab the launch context requested", () => {
  const launchContext: AdvancedSearchLaunchContext = {
    searchLinkRequest: { allWords: ["NASA"], requestedResultsTab: "latest" },
  };
  const draft = { allWords: "NASA Artemis", minLikes: "10" };

  const values = chooseInitialAdvancedSearchValues(launchContext, draft);
  const resultsTab = chooseAdvancedSearchResultsTab(launchContext, "top");
  const builtSearch = buildSearch(writeSearchQuery(convertFormToSearchConditions(values)), resultsTab);

  expect(builtSearch).toEqual({
    searchQuery: "NASA Artemis min_faves:10",
    searchLink: "https://x.com/search?q=NASA+Artemis+min_faves%3A10&src=typed_query&f=live",
  });
});

test("opens a draft on the preferred tab when the launch context names no results tab", () => {
  const draft = { allWords: "NASA" };

  const values = chooseInitialAdvancedSearchValues(undefined, draft);
  const resultsTab = chooseAdvancedSearchResultsTab(undefined, "latest");
  const builtSearch = buildSearch(writeSearchQuery(convertFormToSearchConditions(values)), resultsTab);

  expect(builtSearch).toEqual({
    searchQuery: "NASA",
    searchLink: "https://x.com/search?q=NASA&src=typed_query&f=live",
  });
});
