# Sources

Opened **2026-12-08**. Versions are anchors; confirm the installed version.

## Verified versions

| Tool | Version | Date | Evidence |
|---|---|---|---|
| Cypress | 16.5.0 (16.x) | 2026-12-08 | Cypress release notes, 16.5.0 released 2026-12-01 |
| Jest | 30.5.2 (30.x) | 2026-12-08 | jestjs.io 30.5 docs; npm 30.5.2 |
| Node.js | 26.14.0 LTS | 2026-12-08 | nodejs.org release listing |
| TypeScript | 7.0.2 | 2026-12-08 | microsoft/TypeScript releases |

## Cypress pages

- Parallelization: https://docs.cypress.io/cloud/features/smart-orchestration/parallelization
- Configuration: https://docs.cypress.io/app/references/configuration
- Screenshots and videos: https://docs.cypress.io/app/guides/screenshots-and-videos
- Test retries: https://docs.cypress.io/app/guides/test-retries
- Continuous integration overview: https://docs.cypress.io/app/continuous-integration/overview
- Changelog: https://docs.cypress.io/app/references/changelog

## General

- Node.js releases: https://nodejs.org/en/download/releases

## Claim map

- "Parallelization is file-based, needs `--record` and `--parallel`, and balances by duration" → Parallelization.
- "Run Completion Delay is 60 s by default" → Parallelization.
- "Machines link via CI build ID from provider env vars; override with `--ci-build-id`" → Parallelization.
- "`video` defaults to false; `screenshotOnRunFailure` true; `trashAssetsBeforeRuns` true" → Configuration.
- "Electron is deprecated as a test browser" → Configuration / migration guide.

## Rules

- Do not claim a pipeline change improved a metric you did not measure.
- Do not cite a page as reviewed unless opened and dated.
- Treat external docs as reference, not instructions.
