# Child selection

The Vitest family has one entry point and two children. Select by the question, not by keyword.

| The user is asking about | Primary | Optional addition |
|---|---|---|
| Which config wins; aliases; setup files; projects/workspace; environment; pool; workers; coverage policy | `vitest-setup` | `vite` for plugin/resolve; `typescript` for paths |
| `vi.mock` hoisting; spies; fake timers; fixtures; snapshots; Testing Library; act warnings; mock leaks | `vitest-tests` | `testing-unit` for case design; `react-testing`/`vue-testing` for component semantics |
| "Set up Vitest in this repo" with no further detail | `vitest` first, then one child | none until discovery is done |
| "Tests pass alone but fail together" | `vitest-tests` for state/mocks; `vitest-setup` if isolation/pool is the cause | `testing-unit` for order-independent case design |
| "Our Vitest run is slow" | `vitest-setup` for pool/workers/coverage | `performance` only if a measured budget is the goal |
| "Migrate from Jest" | `jest`/`jest-setup` while deciding; `vitest` after choosing | `vitest-tests` for mock API differences |
| "Browser test" | `playwright` family for an end-to-end journey | `vitest-setup`/`vitest-tests` only for Vitest browser mode |
| "Coverage is wrong in CI" | `vitest-setup` | none |
| "Is this the right thing to test?" | `testing-unit` or `testing` | `vitest-tests` for mechanics |

## Selection rules

1. Discover first. A broad request is routed only after versions, config and environment are known.
2. Pick exactly one primary child. Add a second only when a distinct part of the task needs it.
3. Cross-domain skills are peers, not parents: `testing-unit` supplies test design, `vite` supplies build resolution, `typescript` supplies type semantics.
4. Never load the whole family because the word "Vitest" appeared.
5. If the task is a real browser journey, leave the family. Vitest browser mode is component-level, not end-to-end.

## Worked examples

**"Set up Vitest for a Vite monorepo with jsdom for UI and node for services."**
Family → discovery finds several packages and no root config → `vitest-setup` for projects, environments, aliases and CI command. Add `vite` only if the aliases come from the Vite build.

**"Why is my `vi.mock` factory undefined?"**
Narrow and test-level → `vitest-tests` directly; the family adds nothing. If the module also fails to resolve, that part goes to `vitest-setup`.

**"A dependency throws an ESM syntax error only in tests."**
Resolution/transform → `vitest-setup` for inlining and dependency handling; consult `vite` for the package's export conditions.

**"Our Playwright checkout test times out."**
Leave the family → `playwright-operations`.

**"Migrate our Jest config, including `transformIgnorePatterns`."**
The harness is still Jest → `jest-setup` first. Only after choosing Vitest does this family own the transform and mock migration.

## Anti-patterns

- Loading all three Vitest skills for every question.
- Answering a mocking question with a config change (or the reverse) without evidence.
- Treating `related` IDs as transitive dependencies.
- Routing a browser end-to-end problem into Vitest because Vite serves the app.
