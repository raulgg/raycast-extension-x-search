import { expect, test } from "vitest";
import { type SearchConditions } from "@/features/search-conditions";
import { buildSearchLink } from "@/features/search-link";
import { writeSearchQuery } from "@/features/search-query";

function buildSearchConditions(overrides: Partial<SearchConditions> = {}): SearchConditions {
  return {
    allWords: [],
    exactPhrase: "",
    anyWords: [],
    noneWords: [],
    hashtags: [],
    language: null,
    fromAccounts: [],
    toAccounts: [],
    mentionedAccounts: [],
    replies: "include",
    links: "include",
    minReplies: null,
    minLikes: null,
    minReposts: null,
    fromDate: null,
    toDate: null,
    ...overrides,
  };
}

test.each<[string, Partial<SearchConditions>, string]>([
  ["all of these words", { allWords: ["what's", "happening"] }, "what's happening"],
  ["an exact phrase", { exactPhrase: "happy hour" }, '"happy hour"'],
  ["either word", { anyWords: ["cats", "dogs"] }, "(cats OR dogs)"],
  ["a single any word without parentheses", { anyWords: ["cats"] }, "cats"],
  ["excluded words", { noneWords: ["cats", "dogs"] }, "-cats -dogs"],
  ["one hashtag", { hashtags: ["ThrowbackThursday"] }, "#ThrowbackThursday"],
  ["one account", { fromAccounts: ["X"] }, "from:X"],
  ["accounts replied to", { toAccounts: ["nasa", "esa"] }, "(to:nasa OR to:esa)"],
  ["mentioned accounts", { mentionedAccounts: ["SFBART", "Caltrain"] }, "(@SFBART OR @Caltrain)"],
  ["a minimum of likes", { minLikes: 280 }, "min_faves:280"],
  ["a language", { language: "en" }, "lang:en"],
  ["only replies", { replies: "only" }, "filter:replies"],
  ["excluded replies and only links", { replies: "exclude", links: "only" }, "-filter:replies filter:links"],
])("writes %s", (_name, overrides, expected) => {
  const conditions = buildSearchConditions(overrides);

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe(expected);
});

test("leaves replies and links out of the search query when they are included", () => {
  const conditions = buildSearchConditions({ allWords: ["cats"], replies: "include", links: "include" });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe("cats");
});

test("joins two from-accounts and two hashtags with OR", () => {
  const conditions = buildSearchConditions({ fromAccounts: ["nasa", "esa"], hashtags: ["a", "b"] });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe("(#a OR #b) (from:nasa OR from:esa)");
});

test("drops quotes inside an exact phrase before wrapping it", () => {
  const conditions = buildSearchConditions({ exactPhrase: 'say "hi"' });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe('"say hi"');
});

test.each<[string, number | null, string]>([
  ["omits a zero count", 0, ""],
  ["omits a missing count", null, ""],
  ["omits a negative count", -5, ""],
  ["omits a decimal count", 2.5, ""],
  ["omits NaN", Number.NaN, ""],
  ["omits an infinite count", Number.POSITIVE_INFINITY, ""],
  ["omits 1e21", 1e21, ""],
  ["omits a count above the largest safe integer", 9007199254740992, ""],
  ["writes the largest safe integer", 9007199254740991, "min_faves:9007199254740991"],
])("%s for minimum likes", (_name, minLikes, expected) => {
  const conditions = buildSearchConditions({ minLikes });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe(expected);
});

test("writes a local calendar day and puts until before since", () => {
  expect(process.env.TZ).toBe("America/Los_Angeles");
  const conditions = buildSearchConditions({ fromDate: new Date(2026, 0, 2, 20, 0), toDate: new Date(2026, 1, 1) });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe("until:2026-02-02 since:2026-01-02");
});

test.each([
  ["the same day in From and To", new Date(2026, 0, 2), new Date(2026, 0, 2), "until:2026-01-03 since:2026-01-02"],
  ["To on 31 December", null, new Date(2026, 11, 31), "until:2027-01-01"],
  ["To on the last day of February", null, new Date(2026, 1, 28), "until:2026-03-01"],
])("keeps posts from the To day for %s", (_name, fromDate, toDate, expected) => {
  const conditions = buildSearchConditions({ fromDate, toDate });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe(expected);
});

test("drops a typed OR from any of these words before joining them", () => {
  const conditions = buildSearchConditions({ anyWords: ["cats", "OR", "dogs"] });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe("(cats OR dogs)");
});

test("writes every search condition in the fixed part order", () => {
  const conditions = buildSearchConditions({
    allWords: ["cats", "dogs"],
    exactPhrase: "happy hour",
    anyWords: ["birds", "mice"],
    noneWords: ["spam"],
    hashtags: ["t1", "t2"],
    fromAccounts: ["nasa"],
    toAccounts: ["esa"],
    mentionedAccounts: ["hubble"],
    minReplies: 1,
    minLikes: 2,
    minReposts: 3,
    language: "en",
    fromDate: new Date(2026, 0, 2),
    toDate: new Date(2026, 1, 1),
    replies: "exclude",
    links: "only",
  });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe(
    'cats dogs "happy hour" (birds OR mice) -spam (#t1 OR #t2) from:nasa to:esa @hubble min_replies:1 min_faves:2 min_retweets:3 lang:en until:2026-02-02 since:2026-01-02 -filter:replies filter:links',
  );
});

test("parenthesizes OR in all of these words only when another part exists", () => {
  const alone = buildSearchConditions({ allWords: ["cats", "OR", "dogs"] });
  const withPhrase = buildSearchConditions({
    allWords: ["cats", "OR", "dogs"],
    exactPhrase: "happy hour",
    minLikes: 10,
  });

  const aloneSearchQuery = writeSearchQuery(alone);
  const withPhraseSearchQuery = writeSearchQuery(withPhrase);

  expect(aloneSearchQuery).toBe("cats OR dogs");
  expect(withPhraseSearchQuery).toBe('(cats OR dogs) "happy hour" min_faves:10');
});

test("returns no search query and no search link for empty search conditions", () => {
  const empty = buildSearchConditions();

  const searchQuery = writeSearchQuery(empty);
  const searchLink = buildSearchLink(searchQuery, "top");

  expect(searchQuery).toBe("");
  expect(searchLink).toBeNull();
});

test.each<[string, Partial<SearchConditions>, string]>([
  ["an excluded word with a leading minus", { noneWords: ["-cats"] }, "-cats"],
  ["an excluded word with repeated leading minuses", { noneWords: ["--cats"] }, "-cats"],
  ["a hashtag with a leading hash mark", { hashtags: ["#cats"] }, "#cats"],
  ["a hashtag with repeated leading hash marks", { hashtags: ["##cats"] }, "#cats"],
  ["a from-account with a leading at sign", { fromAccounts: ["@X"] }, "from:X"],
  ["a from-account with repeated leading at signs", { fromAccounts: ["@@X"] }, "from:X"],
  ["an account replied to with a leading at sign", { toAccounts: ["@nasa"] }, "to:nasa"],
  ["an account replied to with repeated leading at signs", { toAccounts: ["@@nasa"] }, "to:nasa"],
  ["a mentioned account with a leading at sign", { mentionedAccounts: ["@SFBART"] }, "@SFBART"],
  ["a mentioned account with repeated leading at signs", { mentionedAccounts: ["@@SFBART"] }, "@SFBART"],
])("writes %s", (_name, overrides, expected) => {
  const conditions = buildSearchConditions(overrides);

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe(expected);
});

test.each<[string, Partial<SearchConditions>]>([
  ["an excluded word that is only a minus", { noneWords: ["-"] }],
  ["an excluded word that is only a padded minus", { noneWords: [" - "] }],
  ["a hashtag that is only a hash mark", { hashtags: ["#"] }],
  ["a hashtag that is only a padded hash mark", { hashtags: [" # "] }],
  ["a from-account that is only an at sign", { fromAccounts: ["@"] }],
  ["a from-account that is only a padded at sign", { fromAccounts: [" @ "] }],
  ["an account replied to that is only an at sign", { toAccounts: ["@"] }],
  ["an account replied to that is only a padded at sign", { toAccounts: [" @ "] }],
  ["a mentioned account that is only an at sign", { mentionedAccounts: ["@"] }],
  ["a mentioned account that is only a padded at sign", { mentionedAccounts: [" @ "] }],
])("omits %s", (_name, overrides) => {
  const conditions = buildSearchConditions(overrides);

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe("");
});

test("returns no search query and no search link when all of these words are empty", () => {
  const conditions = buildSearchConditions({ allWords: ["", ""] });

  const searchQuery = writeSearchQuery(conditions);
  const searchLink = buildSearchLink(searchQuery, "top");

  expect(searchQuery).toBe("");
  expect(searchLink).toBeNull();
});

test("writes the remaining any-word when another entry is empty", () => {
  const conditions = buildSearchConditions({ anyWords: ["", "cats"] });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe("cats");
});

test("writes from:X for a padded from-account", () => {
  const conditions = buildSearchConditions({ fromAccounts: [" @X"] });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe("from:X");
});

test("omits words, hashtags, and accounts that are only whitespace", () => {
  const conditions = buildSearchConditions({
    allWords: ["  "],
    anyWords: [" "],
    noneWords: ["\t"],
    hashtags: ["  ,  "],
    fromAccounts: [" "],
    toAccounts: [","],
    mentionedAccounts: [" , "],
  });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe("");
});

test("splits padded words, hashtags, and accounts before writing them", () => {
  const conditions = buildSearchConditions({
    allWords: ["  what's   happening "],
    anyWords: [" birds   mice ", ""],
    noneWords: ["  -spam   --birds "],
    hashtags: [" #news, ##x , # "],
    fromAccounts: [" nasa, @esa "],
    toAccounts: ["  hubble "],
    mentionedAccounts: [" SFBART, @@Caltrain, @ "],
  });

  const searchQuery = writeSearchQuery(conditions);

  expect(searchQuery).toBe(
    "what's happening (birds OR mice) -spam -birds (#news OR #x) (from:nasa OR from:esa) to:hubble (@SFBART OR @Caltrain)",
  );
});
