import { expect, test } from "vitest";
import { chooseSearchDestination, isSearchDestination } from "@/features/search-destination";
import { type SearchLinkRequest } from "@/features/search-link-request";

/** Raycast AI's arguments are runtime input, so they can hold values the type rules out. */
function castToSearchLinkRequest(toolInput: Record<string, unknown>): SearchLinkRequest {
  return toolInput as SearchLinkRequest;
}

test.each<{ name: string; request: Record<string, unknown>; searchDestination: string }>([
  { name: "a request that names none", request: { allWords: ["cats"] }, searchDestination: "browser" },
  { name: "a request sent with null", request: { requestedDestination: null }, searchDestination: "browser" },
  {
    name: "a request that names the browser",
    request: { requestedDestination: "browser" },
    searchDestination: "browser",
  },
  {
    name: "a request that names Advanced Search",
    request: { requestedDestination: "advanced-search" },
    searchDestination: "advanced-search",
  },
  {
    name: "a request that names an unknown one",
    request: { requestedDestination: "email" },
    searchDestination: "browser",
  },
])("chooses the $searchDestination search destination for $name", ({ request, searchDestination }) => {
  const chosenSearchDestination = chooseSearchDestination(castToSearchLinkRequest(request));

  expect(chosenSearchDestination).toBe(searchDestination);
});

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
