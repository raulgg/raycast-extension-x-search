import { formatCalendarDay, addOneCalendarDay } from "./calendar-day";
import { ANY_LANGUAGE } from "./languages";
import { type AdvancedSearchValues, type FilterMode } from "./search-form";
import { parseWholeNumberDigits } from "./whole-number";

const WORD_SEPARATOR = /\s+/;
const LIST_SEPARATOR = /[\s,]+/;
const LEADING_MINUSES = /^-+/;
const LEADING_HASH_MARKS = /^#+/;
const LEADING_AT_SIGNS = /^@+/;

function splitWords(text: string): string[] {
  return dropEmptyStrings(text.split(WORD_SEPARATOR));
}

function splitList(text: string): string[] {
  return dropEmptyStrings(text.split(LIST_SEPARATOR));
}

function stripLeading(words: string[], leadingMarks: RegExp): string[] {
  return dropEmptyStrings(words.map((word) => word.replace(leadingMarks, "")));
}

function dropEmptyStrings(parts: string[]): string[] {
  return parts.filter((part) => part !== "");
}

function writeOrGroup(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  return `(${items.join(" OR ")})`;
}

function writeAllWordsPart(text: string, hasOtherParts: boolean): string {
  const words = splitWords(text);
  const joinedWords = words.join(" ");
  return hasOtherParts && words.includes("OR") ? `(${joinedWords})` : joinedWords;
}

function writeExactPhrasePart(text: string): string {
  const phrase = text.replace(/"/g, "").trim();
  return phrase === "" ? "" : `"${phrase}"`;
}

function writeAnyWordsPart(text: string): string {
  return writeOrGroup(splitWords(text).filter((word) => word !== "OR"));
}

function writeNoneWordsPart(text: string): string {
  return stripLeading(splitWords(text), LEADING_MINUSES)
    .map((word) => `-${word}`)
    .join(" ");
}

function writeHashtagsPart(text: string): string {
  return writeOrGroup(stripLeading(splitList(text), LEADING_HASH_MARKS).map((tag) => `#${tag}`));
}

function writeAccountsPart(text: string, writeAccount: (account: string) => string): string {
  return writeOrGroup(stripLeading(splitList(text), LEADING_AT_SIGNS).map(writeAccount));
}

function writeMinimumCountPart(operator: string, value: string): string {
  const digits = parseWholeNumberDigits(value);
  if (digits === null || digits === "0") return "";
  return `${operator}:${digits}`;
}

function writeLanguagePart(language: string): string {
  if (language === ANY_LANGUAGE) return "";
  return `lang:${language}`;
}

function writeSincePart(fromDate: Date | null | undefined): string {
  if (fromDate == null) return "";
  return `since:${formatCalendarDay(fromDate)}`;
}

/** X leaves out the until: day, so the day after To keeps posts from To itself. */
function writeUntilPart(toDate: Date | null | undefined): string {
  if (toDate == null) return "";
  return `until:${formatCalendarDay(addOneCalendarDay(toDate))}`;
}

function writeFilterPart(name: string, mode: FilterMode): string {
  if (mode === "only") return `filter:${name}`;
  if (mode === "exclude") return `-filter:${name}`;
  return "";
}

export function writeSearchQuery(values: AdvancedSearchValues): string {
  const otherParts = dropEmptyStrings([
    writeExactPhrasePart(values.exactPhrase),
    writeAnyWordsPart(values.anyWords),
    writeNoneWordsPart(values.noneWords),
    writeHashtagsPart(values.hashtags),
    writeAccountsPart(values.fromAccounts, (account) => `from:${account}`),
    writeAccountsPart(values.toAccounts, (account) => `to:${account}`),
    writeAccountsPart(values.mentionedAccounts, (account) => `@${account}`),
    writeMinimumCountPart("min_replies", values.minReplies),
    writeMinimumCountPart("min_faves", values.minLikes),
    writeMinimumCountPart("min_retweets", values.minReposts),
    writeLanguagePart(values.language),
    writeUntilPart(values.toDate),
    writeSincePart(values.fromDate),
    writeFilterPart("replies", values.replies),
    writeFilterPart("links", values.links),
  ]);
  return dropEmptyStrings([writeAllWordsPart(values.allWords, otherParts.length > 0), ...otherParts]).join(" ");
}
