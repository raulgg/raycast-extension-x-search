import { expect, test } from "vitest";
import { parseWholeNumberText } from "@/features/whole-number";

test.each<[string, string, number | null]>([
  ["whole digits", "280", 280],
  ["leading zeros", "0280", 280],
  ["zero", "0", 0],
  ["the largest safe integer", "9007199254740991", 9007199254740991],
  ["a number above the largest safe integer", "9007199254740992", null],
  ["empty text", "", null],
  ["a decimal", "2.5", null],
  ["a negative number", "-1", null],
  ["digits with spaces", " 280 ", null],
  ["letters", "abc", null],
])("reads %s", (_name, text, expected) => {
  const wholeNumber = parseWholeNumberText(text);

  expect(wholeNumber).toBe(expected);
});
