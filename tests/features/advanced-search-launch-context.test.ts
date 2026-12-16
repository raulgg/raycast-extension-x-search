import { expect, test } from "vitest";
import {
  chooseInitialAdvancedSearchValues,
  type AdvancedSearchLaunchContext,
} from "@/features/advanced-search-launch-context";
import { convertFormToSearchConditions } from "@/features/search-form";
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
