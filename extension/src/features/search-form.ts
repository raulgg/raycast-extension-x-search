import { parseCalendarDay } from "./calendar-day";
import { NOT_A_WHOLE_NUMBER } from "./failure-messages";
import { ANY_LANGUAGE, parseLanguageCode, type LanguageCode } from "./languages";
import { parseFilterMode, type FilterMode, type SearchConditions } from "./search-conditions";
import { parseWholeNumberText } from "./whole-number";
import { splitListItems, splitWords } from "./word-lists";

export type AdvancedSearchValues = {
  allWords: string;
  exactPhrase: string;
  anyWords: string;
  noneWords: string;
  hashtags: string;
  language: string;
  fromAccounts: string;
  toAccounts: string;
  mentionedAccounts: string;
  replies: FilterMode;
  links: FilterMode;
  minReplies: string;
  minLikes: string;
  minReposts: string;
  fromDate: Date | null | undefined;
  toDate: Date | null | undefined;
};

export type AdvancedSearchDraft = Partial<Record<keyof AdvancedSearchValues, unknown>>;

function readDraftText(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function readDraftDay(value: unknown): Date | null {
  if (typeof value === "string") return parseCalendarDay(value);
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  return null;
}

export function restoreAdvancedSearchValues(draft: AdvancedSearchDraft = {}): AdvancedSearchValues {
  return {
    allWords: readDraftText(draft.allWords),
    exactPhrase: readDraftText(draft.exactPhrase),
    anyWords: readDraftText(draft.anyWords),
    noneWords: readDraftText(draft.noneWords),
    hashtags: readDraftText(draft.hashtags),
    language: readDraftText(draft.language, ANY_LANGUAGE),
    fromAccounts: readDraftText(draft.fromAccounts),
    toAccounts: readDraftText(draft.toAccounts),
    mentionedAccounts: readDraftText(draft.mentionedAccounts),
    replies: parseFilterMode(draft.replies),
    links: parseFilterMode(draft.links),
    minReplies: readDraftText(draft.minReplies),
    minLikes: readDraftText(draft.minLikes),
    minReposts: readDraftText(draft.minReposts),
    fromDate: readDraftDay(draft.fromDate),
    toDate: readDraftDay(draft.toDate),
  };
}

export function validateMinimumCountText(value: string | undefined): string | undefined {
  if (value === undefined || value === "") return undefined;
  if (parseWholeNumberText(value) === null) return NOT_A_WHOLE_NUMBER;
  return undefined;
}

/** Never fails: text that is not a whole number, and a language that is not a language code, become no search condition. */
export function convertFormToSearchConditions(values: AdvancedSearchValues): SearchConditions {
  return {
    allWords: splitWords(values.allWords),
    exactPhrase: values.exactPhrase,
    anyWords: splitWords(values.anyWords),
    noneWords: splitWords(values.noneWords),
    hashtags: splitListItems(values.hashtags),
    language: parseLanguageCode(values.language),
    fromAccounts: splitListItems(values.fromAccounts),
    toAccounts: splitListItems(values.toAccounts),
    mentionedAccounts: splitListItems(values.mentionedAccounts),
    replies: values.replies,
    links: values.links,
    minReplies: parseWholeNumberText(values.minReplies),
    minLikes: parseWholeNumberText(values.minLikes),
    minReposts: parseWholeNumberText(values.minReposts),
    fromDate: values.fromDate ?? null,
    toDate: values.toDate ?? null,
  };
}

/** The inverse of convertFormToSearchConditions: converting the values back gives the same search conditions. */
export function convertSearchConditionsToAdvancedSearchValues(conditions: SearchConditions): AdvancedSearchValues {
  return {
    allWords: joinListItems(conditions.allWords),
    exactPhrase: conditions.exactPhrase,
    anyWords: joinListItems(conditions.anyWords),
    noneWords: joinListItems(conditions.noneWords),
    hashtags: joinListItems(conditions.hashtags),
    language: writeLanguageFieldValue(conditions.language),
    fromAccounts: joinListItems(conditions.fromAccounts),
    toAccounts: joinListItems(conditions.toAccounts),
    mentionedAccounts: joinListItems(conditions.mentionedAccounts),
    replies: conditions.replies,
    links: conditions.links,
    minReplies: writeMinimumCountText(conditions.minReplies),
    minLikes: writeMinimumCountText(conditions.minLikes),
    minReposts: writeMinimumCountText(conditions.minReposts),
    fromDate: conditions.fromDate,
    toDate: conditions.toDate,
  };
}

/** Joins with spaces, which splitWords and splitListItems both split on. */
function joinListItems(items: string[]): string {
  return items.join(" ");
}

function writeLanguageFieldValue(language: LanguageCode | null): string {
  return language ?? ANY_LANGUAGE;
}

function writeMinimumCountText(count: number | null): string {
  return count === null ? "" : String(count);
}
