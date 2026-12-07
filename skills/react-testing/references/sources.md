# React testing sources

## When to load this reference

Load when a claim depends on a React, Testing Library, user-event, MSW or axe version, when recording evidence for a test review, or when deciding whether an API exists in the installed major.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [React Versions](https://react.dev/versions) | Current release and version history | Latest 19.3, released 2026-09-09; accessed 2026-12-07 |
| [`act` reference](https://react.dev/reference/react/act) | Async `act`, `IS_REACT_ACT_ENVIRONMENT`, Testing Library interaction | Accessed 2026-12-07 |
| [`<StrictMode>` reference](https://react.dev/reference/react/StrictMode) | Double render, effect and ref cleanup checks | Accessed 2026-12-07 |
| [React 19.3 release](https://react.dev/blog/2026/09/09/react-19-3) | StrictMode effect behaviour during hydration | Published 2026-09-09; accessed 2026-12-07 |
| [React Testing Library introduction](https://testing-library.com/docs/react-testing-library/intro/) | Rendering, `screen`, setup and guiding principles | Page last updated 2024-06-03; accessed 2026-12-07 |
| [About Queries](https://testing-library.com/docs/queries/about/) | Query priority, `getBy`/`queryBy`/`findBy`, `findBy` timeout | Page last updated 2026-12-05; accessed 2026-12-07 |
| [user-event introduction](https://testing-library.com/docs/user-event/intro) | `userEvent.setup()`, awaited interactions, event fidelity | v14 docs; last updated 2023-11-23; accessed 2026-12-07 |
| [MSW documentation](https://mswjs.io/docs/) | Request handlers, response mocking, lifecycle | Docs updated 2026-10-03; accessed 2026-12-07 |
| [axe-core README](https://github.com/dequelabs/axe-core) | Rule coverage, jsdom limitations, integration | axe-core 4.14.1; accessed 2026-12-07 |
| [Jest timer mocks](https://jestjs.io/docs/timer-mocks) | `useFakeTimers`, advancing and restoring time | Accessed 2026-12-07 |
| [Vitest `vi.useFakeTimers`](https://vitest.dev/api/vi.html#vi-usefaketimers) | Fake-timer API and async advancing | Accessed 2026-12-07 |

## Version statements used in this skill

- React 19.3 is the current stable release described by the official blog on 2026-09-09. This is a documentation fact, not a claim about the installed project.
- React 19 expects the async form of `act`; a missing `IS_REACT_ACT_ENVIRONMENT` produces warnings.
- React 18 and later double-invoke effects in development StrictMode. React 19.3 also double-invokes effects during hydration.
- Testing Library v16 `findBy*` retries until a 1000 ms default timeout. Configure it only with a reason.
- `user-event` v14 requires `userEvent.setup()` and awaiting each interaction.
- MSW v3 documentation uses `msw/http`. v2 examples commonly import handlers from `msw`; do not copy one across majors.
- axe-core 4.14.1 reports an average of 57% of WCAG issues on its own rule set, per its README, and `color-contrast` is not reliable under jsdom.
- npm registry versions at 2026-12-07: `@testing-library/react` 16.3.3, `@testing-library/user-event` 14.6.14, `msw` 3.0.9, `axe-core` 4.14.1, `vitest` 5.1.2, `jest` 30.5.2, `jsdom` 31.0.1.

## Claim to source map

| Claim in this skill | Source | Guard |
|---|---|---|
| Query by role and accessible name first | *About Queries* | A missing role or name is a UI defect, not a test-ID problem |
| `findBy*` is the default async query | *About Queries* | Default timeout is 1000 ms in v16 |
| Interactions must be awaited | *user-event introduction* | `userEvent.setup()` is required in v14 |
| `act` has an async form in React 19 | `act` reference | Manual `act` is for custom renderers or direct roots |
| StrictMode double-invokes effects | `<StrictMode>` reference | Keep it enabled; test failures are signals |
| Mock the network, not the data module | MSW documentation | Verify the installed major before copying imports |
| axe covers only a subset of WCAG | axe-core README | Pair it with keyboard and browser checks |
| Full suite must run, not only the focused file | The project's own commands | Record the exact command and result |

## How to use sources

1. Read the installed versions from the manifest and lockfile before citing an API.
2. When a source describes a feature, record the minimum version and whether the project has it.
3. Do not turn a documentation example into a claim that the project's harness is configured that way.
4. Do not cite a coverage percentage, flake rate or performance number unless it comes from the project or a reproducible measurement.
5. When documentation and observed behaviour disagree, report both and treat the tested project behaviour as the working constraint.

## What this skill does not source

- Overall test strategy, coverage gates, contract testing and CI topology: use `testing`.
- End-to-end and visual regression methodology: use the project's E2E tooling and `frontend-testing` when available.
- Full WCAG conformance and assistive-technology expectations: use `frontend-accessibility` and the W3C/WAI guidance.
- State ownership, reducer design or data-fetching policy: use `react-state` and the framework/data skill.
- Hydration or Suspense correctness: use `react-rendering`; a test can reproduce the defect, not fix it.

## Maintenance note

Re-check this table when React, Testing Library, user-event, MSW, axe-core or the runner changes major, and whenever the project upgrades. Record the installed versions and the date of the check; do not update a claim from memory.

## Sources

- React, *React Versions* (latest 19.3, released 2026-09-09), *`act`* and *`<StrictMode>`*, accessed 2026-12-07: https://react.dev/versions and https://react.dev/reference/react/act and https://react.dev/reference/react/StrictMode
- React, *React 19.3* (published 2026-09-09), accessed 2026-12-07: https://react.dev/blog/2026/09/09/react-19-3
- Testing Library, *React Testing Library introduction* (last updated 2024-06-03), *About Queries* (last updated 2026-12-05) and *user-event introduction* (v14; last updated 2023-11-23), accessed 2026-12-07: https://testing-library.com/docs/react-testing-library/intro/ and https://testing-library.com/docs/queries/about/ and https://testing-library.com/docs/user-event/intro
- MSW, *Introduction* and *Mocking responses* (docs updated 2026-10-03), accessed 2026-12-07: https://mswjs.io/docs/
- Deque, *axe-core* README (axe-core 4.14.1; MPL-2.0), accessed 2026-12-07: https://github.com/dequelabs/axe-core
- npm registry, package metadata checked 2026-12-07 (for example `@testing-library/react` latest): https://registry.npmjs.org/@testing-library%2freact/latest
