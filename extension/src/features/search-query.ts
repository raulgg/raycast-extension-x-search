import { formatCalendarDay, addOneCalendarDay } from "./calendar-day";
import { type LanguageCode } from "./languages";
import { type FilterMode, type SearchConditions } from "./search-conditions";
import { dropEmptyStrings } from "./word-lists";

const LEADING_MINUSES = /^-+/;
const LEADING_HASH_MARKS = /^#+/;
const LEADING_AT_SIGNS = /^@+/;

function stripLeading(words: string[], leadingMarks: RegExp): string[] {
  return dropEmptyStrings(words.map((word) => word.replace(leadingMarks, "")));
}

function writeOrGroup(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  return `(${items.join(" OR ")})`;
}

function writeAllWordsPart(words: string[], hasOtherParts: boolean): string {
  const joinedWords = words.join(" ");
  return hasOtherParts && words.includes("OR") ? `(${joinedWords})` : joinedWords;
}

function writeExactPhrasePart(text: string): string {
  const phrase = text.replace(/"/g, "").trim();
  return phrase === "" ? "" : `"${phrase}"`;
}

function writeAnyWordsPart(words: string[]): string {
  return writeOrGroup(words.filter((word) => word !== "OR"));
}

function writeNoneWordsPart(words: string[]): string {
  return stripLeading(words, LEADING_MINUSES)
    .map((word) => `-${word}`)
    .join(" ");
}

function writeHashtagsPart(hashtags: string[]): string {
  return writeOrGroup(stripLeading(hashtags, LEADING_HASH_MARKS).map((tag) => `#${tag}`));
}

function writeAccountsPart(accounts: string[], writeAccount: (account: string) => string): string {
  return writeOrGroup(stripLeading(accounts, LEADING_AT_SIGNS).map(writeAccount));
}

function writeMinimumCountPart(operator: string, minimumCount: number | null): string {
  if (minimumCount === null || minimumCount === 0) return "";
  return `${operator}:${minimumCount}`;
}

function writeLanguagePart(language: LanguageCode | null): string {
  if (language === null) return "";
  return `lang:${language}`;
}

function writeSincePart(fromDate: Date | null): string {
  if (fromDate === null) return "";
  return `since:${formatCalendarDay(fromDate)}`;
}

/** X leaves out the until: day, so the day after To keeps posts from To itself. */
function writeUntilPart(toDate: Date | null): string {
  if (toDate === null) return "";
  return `until:${formatCalendarDay(addOneCalendarDay(toDate))}`;
}

function writeFilterPart(name: string, mode: FilterMode): string {
  if (mode === "only") return `filter:${name}`;
  if (mode === "exclude") return `-filter:${name}`;
  return "";
}

export function writeSearchQuery(conditions: SearchConditions): string {
  const otherParts = dropEmptyStrings([
    writeExactPhrasePart(conditions.exactPhrase),
    writeAnyWordsPart(conditions.anyWords),
    writeNoneWordsPart(conditions.noneWords),
    writeHashtagsPart(conditions.hashtags),
    writeAccountsPart(conditions.fromAccounts, (account) => `from:${account}`),
    writeAccountsPart(conditions.toAccounts, (account) => `to:${account}`),
    writeAccountsPart(conditions.mentionedAccounts, (account) => `@${account}`),
    writeMinimumCountPart("min_replies", conditions.minReplies),
    writeMinimumCountPart("min_faves", conditions.minLikes),
    writeMinimumCountPart("min_retweets", conditions.minReposts),
    writeLanguagePart(conditions.language),
    writeUntilPart(conditions.toDate),
    writeSincePart(conditions.fromDate),
    writeFilterPart("replies", conditions.replies),
    writeFilterPart("links", conditions.links),
  ]);
  return dropEmptyStrings([writeAllWordsPart(conditions.allWords, otherParts.length > 0), ...otherParts]).join(" ");
}
