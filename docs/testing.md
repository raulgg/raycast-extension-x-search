# Testing

The tests are Vitest unit tests for `extension/src/`. They live in `tests/` and import modules through the `@/` alias. The tests are the contract for the search query, the search link, and the search destination the AI tool reports: each test name states one rule.

## Rules

1. One test is one workflow: setup, action, and the assertions that prove it, separated by blank lines. Prefer fewer, longer tests.
2. Write expected values as literals. Never compute them with the code under test, and never compare an exported constant to itself.
3. Assert what an extension user observes, such as the search query or the search link. Do not assert instructional copy (placeholders, info text, toast prose, section labels) or anything TypeScript already enforces.
4. Each test builds its own state. `vitest.config.ts` resets mocks and stubbed globals after every test.
5. Tests stay offline and in process: no x.com, browser, or Raycast window.
6. Production code has no test-only code: no `_resetForTests` exports, no `NODE_ENV` or `VITEST` branches, and no parameters that only tests pass.
7. Do not add a test for a bug that cannot happen again.

Any `console.error` or `console.warn` you have not declared fails the test. Declare each one with the helpers in `tests/console.ts`.

The suite runs in a time zone west of UTC (`vitest.config.ts`), so a calendar day that goes through UTC fails.

## Manual checks

No automated test covers the native Raycast form, drafts, the action panel, preferences, opening x.com, or the AI tool in AI Chat. When a change touches one of them, run `npm run dev`, try each path the change affects, and list what you checked in the pull request.

For the AI tool, set Raycast to ask before it runs tools, then check each search destination in AI Chat and in Quick AI: it opens what Raycast AI's reply says, and only the preferred browser shows the card. There, Allow opens the search, Deny doesn't, and Always allow skips the card the next time; remove it under See Allow List.

## Running

```sh
npm test
npx --no-install vitest run tests/features/search-query.test.ts
npm run quality-check
```

Run `npm run quality-check` before you finish. It runs the same checks as the Quality workflow.

When an AI tool, its JSDoc, or `extension/ai.yaml` changes, also run the evals in `ai.yaml` from `extension/`. Sign in with `npx ray login` if the CLI asks.

```sh
npx ray evals
```

The evals stay out of `quality-check` and CI, because Raycast runs them remotely and they need a login.

Evals are probabilistic. A rare miss on one check is a known gap, not a failure, unless it repeats.
