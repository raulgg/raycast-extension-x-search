import { expect, test } from "vitest";
import { buildSearchConditions } from "../search-conditions";
import {
  convertFormToSearchConditions,
  convertSearchConditionsToAdvancedSearchValues,
  restoreAdvancedSearchValues,
  validateMinimumCountText,
  type AdvancedSearchValues,
} from "@/features/search-form";
import { findProblemsInSearchConditions } from "@/features/search-problems";
import { writeSearchQuery } from "@/features/search-query";

test.each([
  ["empty input", "", undefined],
  ["missing input", undefined, undefined],
  ["whole digits", "280", undefined],
  ["a decimal", "2.5", "Use a whole number"],
  ["a whole number written with a decimal zero", "10.0", "Use a whole number"],
  ["letters", "abc", "Use a whole number"],
  ["digits mixed with letters", "10abc", "Use a whole number"],
  ["the largest safe integer", "9007199254740991", undefined],
  ["a number above the largest safe integer", "9007199254740992", "Use a whole number"],
])("validates count %s", (_name, input, expected) => {
  const error = validateMinimumCountText(input);

  expect(error).toBe(expected);
});

test("merges draft values over an empty form", () => {
  const empty = restoreAdvancedSearchValues();
  const restored = restoreAdvancedSearchValues({ exactPhrase: "happy hour", replies: "only" });

  const emptySearchQuery = writeSearchQuery(convertFormToSearchConditions(empty));
  const restoredSearchQuery = writeSearchQuery(convertFormToSearchConditions(restored));

  expect(emptySearchQuery).toBe("");
  expect(restoredSearchQuery).toBe('"happy hour" filter:replies');
});

test("restores a YYYY-MM-DD draft as that local calendar day", () => {
  const restored = restoreAdvancedSearchValues({ fromDate: "2026-01-02", toDate: "2026-02-01" });

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(restored));

  expect(restored.fromDate).toEqual(new Date(2026, 0, 2));
  expect(restored.toDate).toEqual(new Date(2026, 1, 1));
  expect(searchQuery).toBe("until:2026-02-02 since:2026-01-02");
});

test.each([
  ["an impossible day", "2026-02-31"],
  ["a timestamp", "2026-01-02T00:00:00.000Z"],
  ["an invalid date", new Date(Number.NaN)],
])("drops a draft From date that is %s", (_name, fromDate) => {
  const restored = restoreAdvancedSearchValues({ fromDate });

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(restored));

  expect(restored.fromDate).toBeNull();
  expect(searchQuery).toBe("");
});

test("submitted empty From and To are no dates and write no date parts", () => {
  const submitted = { ...restoreAdvancedSearchValues({ allWords: "cats" }), fromDate: undefined, toDate: undefined };

  const conditions = convertFormToSearchConditions(submitted);
  const problems = findProblemsInSearchConditions(conditions);
  const searchQuery = writeSearchQuery(conditions);

  expect(problems).toEqual([]);
  expect(searchQuery).toBe("cats");
});

test("restores an unknown replies draft as include", () => {
  const restored = restoreAdvancedSearchValues({ replies: "sometimes" });

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(restored));

  expect(restored.replies).toBe("include");
  expect(searchQuery).toBe("");
});

test("restores only text draft values and drops fields the form does not have", () => {
  const draft = { allWords: 280, exactPhrase: "happy hour", fromDate: 0, retiredField: "cats" };

  const restored = restoreAdvancedSearchValues(draft);
  const searchQuery = writeSearchQuery(convertFormToSearchConditions(restored));

  expect(restored).not.toHaveProperty("retiredField");
  expect(restored.allWords).toBe("");
  expect(restored.fromDate).toBeNull();
  expect(searchQuery).toBe('"happy hour"');
});

test.each<[string, Partial<AdvancedSearchValues>, string]>([
  ["all of these words", { allWords: "what's  happening" }, "what's happening"],
  ["one hashtag", { hashtags: "#ThrowbackThursday" }, "#ThrowbackThursday"],
  ["one account", { fromAccounts: "@X" }, "from:X"],
  ["accounts replied to", { toAccounts: "@nasa, @esa" }, "(to:nasa OR to:esa)"],
  ["mentioned accounts", { mentionedAccounts: "@SFBART @Caltrain" }, "(@SFBART OR @Caltrain)"],
])("writes %s typed in the form", (_name, draft, expected) => {
  const values = restoreAdvancedSearchValues(draft);

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe(expected);
});

test("splits mentioned accounts on commas and strips every leading @", () => {
  const values = restoreAdvancedSearchValues({ fromAccounts: "@@X", mentionedAccounts: "@SFBART, @Caltrain" });

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe("from:X (@SFBART OR @Caltrain)");
});

test("splits hashtags on commas as accounts are split", () => {
  const values = restoreAdvancedSearchValues({ hashtags: "#cats,#dogs, birds" });

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe("(#cats OR #dogs OR #birds)");
});

test("writes one hashtag from a word and collapses extra hash marks", () => {
  const word = restoreAdvancedSearchValues({ hashtags: "ThrowbackThursday" });
  const repeated = restoreAdvancedSearchValues({ hashtags: "##ThrowbackThursday" });

  const wordSearchQuery = writeSearchQuery(convertFormToSearchConditions(word));
  const repeatedSearchQuery = writeSearchQuery(convertFormToSearchConditions(repeated));

  expect(wordSearchQuery).toBe("#ThrowbackThursday");
  expect(repeatedSearchQuery).toBe("#ThrowbackThursday");
});

test("strips leading minuses from an excluded word before adding one", () => {
  const values = restoreAdvancedSearchValues({ noneWords: "-cats" });

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe("-cats");
});

test.each([
  ["strips leading zeros", "0280", "min_faves:280"],
  ["omits a zero count", "0", ""],
  ["omits letters", "abc", ""],
  ["omits a decimal", "2.5", ""],
  ["omits a whole number written with a decimal zero", "10.0", ""],
  ["omits a fraction below one", "0.9", ""],
  ["omits digits mixed with letters", "10abc", ""],
  ["writes the largest safe integer", "9007199254740991", "min_faves:9007199254740991"],
  ["omits a number above the largest safe integer", "9007199254740992", ""],
])("%s typed in minimum likes", (_name, minLikes, expected) => {
  const values = restoreAdvancedSearchValues({ minLikes });

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe(expected);
});

test.each([
  ["writes a language code", "en", "lang:en"],
  ["omits any language", "", ""],
  ["omits an unknown language code", "xx", ""],
])("%s chosen in the form", (_name, language, expected) => {
  const values = restoreAdvancedSearchValues({ language });

  const searchQuery = writeSearchQuery(convertFormToSearchConditions(values));

  expect(searchQuery).toBe(expected);
});

test("gives back the same search conditions after they round-trip through Advanced Search values", () => {
  const conditions = buildSearchConditions({
    allWords: ["launch", "OR", "release"],
    exactPhrase: "AI agents",
    anyWords: ["cats", "dogs"],
    noneWords: ["spam"],
    hashtags: ["raycast", "#macOS"],
    language: "es",
    fromAccounts: ["raycast", "vercel"],
    toAccounts: ["vercel", "nextjs"],
    mentionedAccounts: ["x"],
    replies: "only",
    links: "exclude",
    minReplies: 3,
    minLikes: 100,
    minReposts: 0,
    fromDate: new Date(2026, 10, 1),
    toDate: new Date(2026, 11, 1),
  });

  const values = convertSearchConditionsToAdvancedSearchValues(conditions);
  const roundTripConditions = convertFormToSearchConditions(values);

  expect(roundTripConditions).toEqual(conditions);
  expect(writeSearchQuery(roundTripConditions)).toBe(
    '(launch OR release) "AI agents" (cats OR dogs) -spam (#raycast OR #macOS) (from:raycast OR from:vercel) (to:vercel OR to:nextjs) @x min_replies:3 min_faves:100 lang:es until:2026-12-02 since:2026-11-01 filter:replies -filter:links',
  );
});

test("gives back empty search conditions after they round-trip through empty Advanced Search values", () => {
  const conditions = buildSearchConditions();

  const values = convertSearchConditionsToAdvancedSearchValues(conditions);
  const roundTripConditions = convertFormToSearchConditions(values);

  expect(values).toEqual({
    allWords: "",
    exactPhrase: "",
    anyWords: "",
    noneWords: "",
    hashtags: "",
    language: "",
    fromAccounts: "",
    toAccounts: "",
    mentionedAccounts: "",
    replies: "include",
    links: "include",
    minReplies: "",
    minLikes: "",
    minReposts: "",
    fromDate: null,
    toDate: null,
  });
  expect(roundTripConditions).toEqual(conditions);
  expect(writeSearchQuery(roundTripConditions)).toBe("");
});
