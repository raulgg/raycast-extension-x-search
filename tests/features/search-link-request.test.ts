import { expect, onTestFinished, test, vi } from "vitest";
import {
  convertRequestToSearchConditions,
  findProblemsInSearchLinkRequest,
  type SearchLinkRequest,
} from "@/features/search-link-request";
import { writeSearchQuery } from "@/features/search-query";

/** Raycast AI's arguments are runtime input, so they can hold values the type rules out. */
function castToSearchLinkRequest(toolInput: Record<string, unknown>): SearchLinkRequest {
  return toolInput as SearchLinkRequest;
}

test("writes the search query for a request with every field", () => {
  const request: SearchLinkRequest = {
    allWords: ["launch"],
    exactPhrase: "AI agents",
    anyWords: ["cats", "dogs"],
    noneWords: ["spam"],
    hashtags: ["raycast"],
    requestedLanguage: "en",
    fromAccounts: ["raycast"],
    toAccounts: ["vercel"],
    mentionedAccounts: ["x"],
    replies: "exclude",
    links: "only",
    minReplies: 3,
    minLikes: 100,
    minReposts: 5,
    fromDate: "2026-11-01",
    toDate: "2026-12-01",
    requestedResultsTab: "latest",
    requestedDestination: "advanced-search",
  };

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([]);
  expect(searchQuery).toBe(
    'launch "AI agents" (cats OR dogs) -spam #raycast from:raycast to:vercel @x min_replies:3 min_faves:100 min_retweets:5 lang:en until:2026-12-02 since:2026-11-01 -filter:replies filter:links',
  );
});

test("writes an empty search query for an empty request", () => {
  const request: SearchLinkRequest = {};

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([]);
  expect(searchQuery).toBe("");
});

test("treats fields sent as null as missing", () => {
  const request = castToSearchLinkRequest({
    allWords: ["cats"],
    exactPhrase: null,
    anyWords: null,
    requestedLanguage: null,
    fromAccounts: null,
    replies: null,
    links: null,
    minLikes: null,
    fromDate: null,
    toDate: null,
    requestedResultsTab: null,
    requestedDestination: null,
  });

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([]);
  expect(searchQuery).toBe("cats");
});

test("searches posts in every language for a language sent as an empty string", () => {
  const request: SearchLinkRequest = { allWords: ["cats"], requestedLanguage: "" };

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([]);
  expect(searchQuery).toBe("cats");
});

test("splits a list sent as one string and drops values of the wrong type, without a search problem", () => {
  const request = castToSearchLinkRequest({ allWords: "cats dogs", hashtags: [5], anyWords: [null], exactPhrase: 42 });

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([]);
  expect(searchQuery).toBe("cats dogs");
});

test("splits list items that hold several words or accounts", () => {
  const request: SearchLinkRequest = { allWords: ["AI  agents"], fromAccounts: ["raycast, vercel"] };

  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(searchQuery).toBe("AI agents (from:raycast OR from:vercel)");
});

test("leaves values X cannot search out of the search query", () => {
  const request = castToSearchLinkRequest({
    allWords: ["cats"],
    requestedLanguage: "xx",
    replies: "never",
    minLikes: 1.5,
    fromDate: "2026-02-30",
  });

  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(searchQuery).toBe("cats");
});

test.each([
  {
    name: "a day that is not on the calendar",
    request: { fromDate: "2026-02-30" },
    problem: { kind: "notCalendarDay", field: "fromDate" },
  },
  {
    name: "a day not in YYYY-MM-DD format",
    request: { toDate: "12/01/2026" },
    problem: { kind: "notCalendarDay", field: "toDate" },
  },
  {
    name: "a count with a fraction",
    request: { minLikes: 1.5 },
    problem: { kind: "notWholeNumber", field: "minLikes" },
  },
  { name: "a negative count", request: { minLikes: -1 }, problem: { kind: "notWholeNumber", field: "minLikes" } },
  {
    name: "a count above the safe integers",
    request: { minReposts: 2 ** 53 },
    problem: { kind: "notWholeNumber", field: "minReposts" },
  },
  { name: "an unknown language", request: { requestedLanguage: "xx" }, problem: { kind: "unknownLanguage" } },
  {
    name: "an unknown filter mode",
    request: { replies: "never" },
    problem: { kind: "unknownFilterMode", field: "replies" },
  },
  {
    name: "an unknown results tab",
    request: { requestedResultsTab: "for-you" },
    problem: { kind: "unknownResultsTab" },
  },
  {
    name: "an unknown search destination",
    request: { requestedDestination: "email" },
    problem: { kind: "unknownSearchDestination" },
  },
])("finds $name", ({ request, problem }) => {
  const problems = findProblemsInSearchLinkRequest(castToSearchLinkRequest(request));

  expect(problems).toEqual([problem]);
});

test("finds fields sent as the wrong type and leaves them out of the search query", () => {
  const request = castToSearchLinkRequest({
    allWords: ["cats"],
    requestedLanguage: 1,
    replies: true,
    links: 1,
    minLikes: "100",
    fromDate: 20261101,
    requestedResultsTab: false,
  });

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([
    { kind: "unknownLanguage" },
    { kind: "unknownFilterMode", field: "replies" },
    { kind: "unknownFilterMode", field: "links" },
    { kind: "notWholeNumber", field: "minLikes" },
    { kind: "notCalendarDay", field: "fromDate" },
    { kind: "unknownResultsTab" },
  ]);
  expect(searchQuery).toBe("cats");
});

test("accepts the first pickable day and today for Advanced Search", () => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  vi.setSystemTime(new Date(2026, 11, 16, 23, 30));
  const request: SearchLinkRequest = {
    allWords: ["cats"],
    fromDate: "2006-01-01",
    toDate: "2026-12-16",
    requestedDestination: "advanced-search",
  };

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([]);
  expect(searchQuery).toBe("cats until:2026-12-17 since:2006-01-01");
});

test("finds a day before 2006 and a day after today for Advanced Search, in field order", () => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  vi.setSystemTime(new Date(2026, 11, 16, 23, 30));
  const request: SearchLinkRequest = {
    allWords: ["cats"],
    fromDate: "2005-12-31",
    toDate: "2026-12-17",
    requestedDestination: "advanced-search",
  };

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([
    { kind: "notPickableCalendarDay", field: "fromDate" },
    { kind: "notPickableCalendarDay", field: "toDate" },
  ]);
  expect(searchQuery).toBe("cats until:2026-12-18 since:2005-12-31");
});

test("reports a day that is not on the calendar before an unpickable day", () => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  vi.setSystemTime(new Date(2026, 11, 16, 23, 30));
  const request: SearchLinkRequest = {
    allWords: ["cats"],
    fromDate: "2005-02-30",
    toDate: "2026-12-17",
    requestedDestination: "advanced-search",
  };

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([
    { kind: "notCalendarDay", field: "fromDate" },
    { kind: "notPickableCalendarDay", field: "toDate" },
  ]);
  expect(searchQuery).toBe("cats until:2026-12-18");
});

test.each<{ name: string; request: SearchLinkRequest }>([
  {
    name: "the preferred browser",
    request: {
      allWords: ["cats"],
      fromDate: "2005-12-31",
      toDate: "2026-12-17",
      requestedDestination: "browser",
    },
  },
  {
    name: "an omitted search destination",
    request: { allWords: ["cats"], fromDate: "2005-12-31", toDate: "2026-12-17" },
  },
  {
    name: "link in reply",
    request: {
      allWords: ["cats"],
      fromDate: "2005-12-31",
      toDate: "2026-12-17",
      requestedDestination: "link-in-reply",
    },
  },
])("keeps a day before 2006 and a day after today for $name", ({ request }) => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  vi.setSystemTime(new Date(2026, 11, 16, 23, 30));

  const problems = findProblemsInSearchLinkRequest(request);
  const searchQuery = writeSearchQuery(convertRequestToSearchConditions(request));

  expect(problems).toEqual([]);
  expect(searchQuery).toBe("cats until:2026-12-18 since:2005-12-31");
});

test("finds every search problem in field order", () => {
  const request = castToSearchLinkRequest({
    requestedDestination: "email",
    requestedResultsTab: "for-you",
    toDate: "12/01/2026",
    minLikes: -1,
    links: "never",
    requestedLanguage: "xx",
  });

  const problems = findProblemsInSearchLinkRequest(request);

  expect(problems).toEqual([
    { kind: "unknownLanguage" },
    { kind: "unknownFilterMode", field: "links" },
    { kind: "notWholeNumber", field: "minLikes" },
    { kind: "notCalendarDay", field: "toDate" },
    { kind: "unknownResultsTab" },
    { kind: "unknownSearchDestination" },
  ]);
});
