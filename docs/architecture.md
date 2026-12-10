# Architecture

X Search writes a search query, builds the search link, and opens it on x.com, and the AI tool also gives it to Raycast AI. It does not fetch posts or sign in to X.

## Repository layout

- `extension/` is the package that ships to the Raycast Store. Raycast's publish tooling copies the whole folder, so only shipped files go there.
- `tests/`, `docs/`, and the root config files are for development only.
- `design/` holds the icon source. It does not ship.

## Source layers

`extension/src/` has four layers. An arrow means "may import".

```mermaid
flowchart TD
  Entry["Entrypoints: src/*.tsx<br/>one per command"]
  Tools["Entrypoints: src/tools/*.ts<br/>one per AI tool"]
  Components["components/<br/>Raycast UI"]
  Lib["lib/<br/>Raycast calls outside the UI"]
  Features["features/<br/>plain TypeScript rules"]
  Raycast(["Raycast API"])

  Entry --> Components
  Entry --> Lib
  Entry --> Features
  Tools --> Lib
  Tools --> Features
  Components --> Features
  Lib --> Features
  Entry -.-> Raycast
  Tools -.-> Raycast
  Components -.-> Raycast
  Lib -.-> Raycast
```

- **Entrypoints** (`src/*.tsx` and `src/tools/*.ts`) each wire one command or AI tool and own its failure feedback.
- **`components/`** renders the parts of a command's UI.
- **`lib/`** wraps the Raycast calls that are not UI, such as preferences and opening links.
- **`features/`** decides what each search contains. The tests cover it.

`extension/eslint.config.js` enforces these arrows. Change its `dependencies` map and this diagram together.
