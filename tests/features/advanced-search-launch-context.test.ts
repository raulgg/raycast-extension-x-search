import { expect, test } from "vitest";
import { chooseInitialAdvancedSearchValues } from "@/features/advanced-search-launch-context";
import { convertFormToSearchConditions } from "@/features/search-form";
import { writeSearchQuery } from "@/features/search-query";

test("fills Advanced Search from the search link request in the launch context", () => {
  const launchContext = {
    searchLinkRequest: {
      allWords: ["launch", "AI"],
      fromAccounts: ["raycast", "vercel"],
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

test("fills Advanced Search from the launch context instead of the draft", () => {
  const launchContext = { searchLinkRequest: { allWords: ["cats"] } };
  const draft = { allWords: "dogs", exactPhrase: "happy hour", minLikes: "10" };

  const values = chooseInitialAdvancedSearchValues(launchContext, draft);
  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe("cats");
});

test.each<[string, unknown]>([
  ["no launch context", undefined],
  ["a launch context that is null", null],
  ["a launch context that is text", "cats"],
  ["a launch context that is a list", [{ allWords: ["cats"] }]],
  ["a launch context without a search link request", { allWords: ["cats"] }],
  ["a search link request that is null", { searchLinkRequest: null }],
  ["a search link request that is text", { searchLinkRequest: "cats" }],
  ["a search link request that is a list", { searchLinkRequest: ["cats"] }],
])("fills Advanced Search from the draft for %s", (_name, launchContext) => {
  const draft = { exactPhrase: "happy hour", replies: "only" };

  const values = chooseInitialAdvancedSearchValues(launchContext, draft);
  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe('"happy hour" filter:replies');
});

test("starts Advanced Search empty with neither a search link request nor a draft", () => {
  const values = chooseInitialAdvancedSearchValues({}, undefined);

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe("");
});
