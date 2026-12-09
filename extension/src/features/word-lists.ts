const WORD_SEPARATOR = /\s+/;
const LIST_ITEM_SEPARATOR = /[\s,]+/;

export function splitWords(text: string): string[] {
  return dropEmptyStrings(text.split(WORD_SEPARATOR));
}

export function splitListItems(text: string): string[] {
  return dropEmptyStrings(text.split(LIST_ITEM_SEPARATOR));
}

export function dropEmptyStrings(parts: string[]): string[] {
  return parts.filter((part) => part !== "");
}
