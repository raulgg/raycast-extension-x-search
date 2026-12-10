import { expect, test } from "vitest";
import { isSearchDestination } from "@/features/search-destination";

test.each([
  { value: "browser", isExpectedSearchDestination: true },
  { value: "advanced-search", isExpectedSearchDestination: true },
  { value: "Advanced Search", isExpectedSearchDestination: false },
  { value: "", isExpectedSearchDestination: false },
  { value: null, isExpectedSearchDestination: false },
  { value: undefined, isExpectedSearchDestination: false },
])(
  "recognizes $value as a search destination: $isExpectedSearchDestination",
  ({ value, isExpectedSearchDestination }) => {
    const isKnownSearchDestination = isSearchDestination(value);

    expect(isKnownSearchDestination).toBe(isExpectedSearchDestination);
  },
);
