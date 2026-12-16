# X Search Changelog

## [Build X Search Link AI Tool] - {PR_MERGE_DATE}

- Mention `@x-search` in Raycast AI and describe the posts you want. The Build X Search Link AI tool writes the search query and its search link, then opens it on x.com. Raycast may ask before it opens, depending on your tool permissions. It does not read posts.
- Ask for Advanced Search, such as "set up an advanced search for…" or "let me edit…", and it opens with the search filled in, ready to edit before you search.
- Ask for the link inline, such as "just the link" or "don't open it", and Raycast AI gives the search link and search query in its reply without opening anything.
- If your request names no search conditions, such as "find me some posts", Raycast AI asks which posts you want instead of guessing.

## [Clearer Labels] - {PR_MERGE_DATE}

- Copy Query is now Copy Search Query, and Minimum likes matches the other minimum fields. A minimum count too large for X to read now asks for a whole number.

## [Past Dates Only] - 2026-12-09

- Advanced Search: set today as the max date for the From and To inputs. Dates in the future are no longer allowed, so suggestions such as "Tomorrow" or "in 1 week" won't be displayed.

## [Initial Version] - 2026-12-08

- Run Advanced Search to search X posts by words, language, accounts, replies, links, engagement, and dates, and open the search on x.com in any results tab.
- Run Quick Search to type a search query as you would in X's search box and open it on x.com.
- Set a Preferred Tab and a Preferred Browser in the extension preferences.
