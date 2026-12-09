import { parseCalendarDay } from "./calendar-day";
import { ANY_LANGUAGE } from "./languages";
import { parseWholeNumberDigits } from "./whole-number";

export const FILTER_MODES = ["include", "only", "exclude"] as const;

export type FilterMode = (typeof FILTER_MODES)[number];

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

function isFilterMode(value: unknown): value is FilterMode {
  return FILTER_MODES.some((mode) => mode === value);
}

export function parseFilterMode(value: unknown): FilterMode {
  return isFilterMode(value) ? value : "include";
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
  if (parseWholeNumberDigits(value) === null) return "Use a whole number";
  return undefined;
}

function computeCalendarDayStartMilliseconds(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function isFromDateAfterToDate(fromDate: Date | null | undefined, toDate: Date | null | undefined): boolean {
  if (fromDate == null || toDate == null) return false;
  return computeCalendarDayStartMilliseconds(fromDate) > computeCalendarDayStartMilliseconds(toDate);
}
