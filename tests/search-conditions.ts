import { type SearchConditions } from "@/features/search-conditions";

/** Search conditions with nothing to search, apart from the given overrides. */
export function buildSearchConditions(overrides: Partial<SearchConditions> = {}): SearchConditions {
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
