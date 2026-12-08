<p align="center">
  <img src="extension/assets/extension-icon-flat.png" width="128" alt="X Search icon">
</p>

<h1 align="center">X Search Raycast Extension</h1>

<p align="center">
  <a href="https://www.raycast.com/raulg/x-search"><img alt="X Search installs on the Raycast Store" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fwww.raycast.com%2Fapi%2Fv1%2Fextensions%2Fraulg%2Fx-search&amp;query=%24.download_count&amp;suffix=%20installs&amp;label=Raycast&amp;color=FF6363&amp;logo=raycast&amp;logoColor=white&amp;style=flat-square"></a>
  <a href="https://github.com/raulgg/raycast-extension-x-search/actions/workflows/quality.yaml"><img alt="Quality workflow status" src="https://img.shields.io/github/actions/workflow/status/raulgg/raycast-extension-x-search/quality.yaml?branch=main&amp;style=flat-square&amp;label=quality"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/raulgg/raycast-extension-x-search?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://www.raycast.com/raulg/x-search"><img alt="Install X Search from the Raycast Store" height="64" src="https://www.raycast.com/raulg/x-search/install_button@2x.png"></a>
</p>

Development repository for the X Search Raycast extension.

Advanced Search fills in the same fields as X's advanced search. Quick Search opens a search query as typed. Both open the search on x.com. Results stay on x.com.

## Screenshots

Advanced Search with the Words fields filled in and English as the language.

![Advanced Search with words, an exact phrase, hashtags, and a language](extension/metadata/x-search-1.png)

Accounts and Filters. The search keeps posts from @NASA that mention @NASASun and leaves out replies.

![Advanced Search with From and Mentioning accounts, and replies left out](extension/metadata/x-search-2.png)

Engagement and Dates. The search keeps posts with at least 500 Likes and 50 reposts, published from 6 to 10 April 2026.

![Advanced Search with minimum Likes and reposts, and a From and To date](extension/metadata/x-search-3.png)

Search in opens the advanced search in any results tab.

![The Search in submenu listing Top, Latest, People, Media, and Lists](extension/metadata/x-search-4.png)

Quick Search takes a search query typed as in X's search box.

![Quick Search in Raycast's root search with a search query typed](extension/metadata/x-search-5.png)

## Two repositories

- **This development repository** holds the extension, its tests, and the contributor docs. Development happens here.
- **The Store repository**, [raycast/extensions](https://github.com/raycast/extensions), holds the copy the [Raycast Store](https://www.raycast.com/raulg/x-search) ships, in [`extensions/x-search`](https://github.com/raycast/extensions/tree/main/extensions/x-search). It has no tests.

Please open issues and pull requests here. A repository sync keeps the extension code the same in both. [ADR 0001](docs/adr/0001-development-and-store-repositories.md) explains why there are two repositories.

The Store package is [extension/](extension/), and its [README](extension/README.md) is what extension users read in the Store.

## Develop

```sh
npm install
npm run dev
npm run quality-check
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing the extension. [docs/architecture.md](docs/architecture.md) maps the code, and [GLOSSARY.md](GLOSSARY.md) defines the terms used here.
