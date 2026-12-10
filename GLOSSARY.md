# X Search

A Raycast extension that writes an X search query and opens the results on x.com, and the AI tool also gives its search link to Raycast AI.

## Search

**Advanced search**:
The form in this extension. Its fields fill in the search conditions: words, language, accounts, replies, links, engagement, and dates. The date fields are labeled From and To. The account fields are labeled From these accounts, To these accounts, and Mentioning these accounts.
_Avoid_: advanced query builder, search builder, filter screen

**Draft**:
The field values Raycast keeps when you close Advanced Search without searching. A search drops it.
_Avoid_: saved form, autosave, cache

**Quick search**:
The command where you type your own search query, as in X's search box, and open it on x.com.
_Avoid_: simple search, basic search, raw search

**Search conditions**:
What a post must meet to be found: words, accounts, language, filters, minimum counts, and dates. Advanced Search and the AI tool fill them in, and they are written as the search query. Quick Search has none, because its search query is typed as is. A filter is one kind of search condition.
_Avoid_: criteria, search fields, query fields, search filters, search params

**Search query**:
The text X's search box would contain. Advanced Search and the AI tool write it from the search conditions. Quick Search uses it as typed.
_Avoid_: search string, filter string, q, query (alone)

**Query part**:
The piece of the search query that one search condition writes, such as `from:X` or `min_faves:280`. Empty parts are left out.
_Avoid_: clause, segment, token, chunk

**Search link**:
The x.com address that opens a search query.
_Avoid_: search URL, deep link, results link

**Results tab**:
Top, Latest, People, Media, or Lists on X's search results page. People is X's name for the tab of accounts; elsewhere, say account.
_Avoid_: feed, timeline, sort, filter, search filter

**Preferred tab**:
The results tab set in the extension preferences, Top or Latest. A search opens it unless you choose another results tab.
_Avoid_: default tab, saved tab, results preference

**Preferred browser**:
The web browser set in the extension preferences. A search opens in it. With none set, the system browser opens the search link.
_Avoid_: default browser, browser preference

**AI tool**:
What Raycast AI calls when an extension user mentions `@x-search` in AI Chat or Quick AI. X Search's AI tool writes a search query from search conditions, builds its search link, and sends the search to a search destination. It does not read posts.
_Avoid_: AI command, AI function, plugin, skill

**Search destination**:
Where the AI tool sends the search it builds: the preferred browser, which opens the search link; Advanced Search, which opens with its fields filled in; or Link in reply, which opens nothing. The extension user names it in the request. When the request names none, the search goes to the preferred browser.
_Avoid_: action, mode, target, output, delivery

**Link in reply**:
The search destination where the AI tool gives the search link and search query in its reply and opens nothing.
_Avoid_: show only, preview, dry run

**Extension user**:
A person who uses X Search in Raycast.
_Avoid_: user, customer

**Post**:
A message published on X.
_Avoid_: tweet

**Original post**:
A post that is not a reply.
_Avoid_: tweet, root post

**Reply**:
A post sent in reply to an account.
_Avoid_: comment, response

**Account**:
A person or organization on X that can send, receive, or be mentioned in a post.
_Avoid_: user, profile, handle

**Like**:
A mark of approval on a post.
_Avoid_: favorite, fave

**Repost**:
A post shared again by another account.
_Avoid_: retweet

## Filters

**Filter**:
A search condition that keeps or leaves out posts of a kind, such as replies or posts with links.
_Avoid_: tab, refinement

**Include**:
Replies, or posts with links, stay in the results together with the other posts.
_Avoid_: all, both, on

**Only**:
The results contain only replies, or only posts with links.
_Avoid_: exclusive, just

**Exclude**:
Replies, or posts with links, are left out of the results.
_Avoid_: off, hide, without

## Repositories

**Development repository**:
This repository, where X Search is developed and tested.
_Avoid_: dev repo, main repo, source repo

**Store repository**:
Raycast's repository of Store extensions. The Store ships X Search from its `extensions/x-search` folder.
_Avoid_: submission repo, Raycast repo, upstream

**Repository sync**:
Bringing the development repository and the Store repository to the same extension, in either direction. A pull brings Store repository changes into the development repository, and a publish sends development repository changes to the Store repository.
_Avoid_: sync, mirror, merge back
