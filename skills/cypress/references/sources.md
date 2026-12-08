# Sources

All pages were opened on **2026-12-08**. Versions are anchors, not assumptions about a project.

## Verified versions

| Tool | Version | Date checked | Evidence |
|---|---|---|---|
| Cypress | 16.5.0 (16.x line) | 2026-12-08 | Cypress changelog/release notes; 16.5.0 released 2026-12-01 |
| Jest | 30.5.2 (30.x line) | 2026-12-08 | jestjs.io version selector (30.5 docs); npm 30.5.2 published 2026-09-18 |
| Node.js | 26.14.0 LTS ("Lithium") | 2026-12-08 | nodejs.org release listing; 26.x Active LTS |
| TypeScript | 7.0.2 (7.x line) | 2026-12-08 | microsoft/TypeScript releases; 7.1 in RC |

The authoring environment is Node.js 26.14.0. A project may run older majors; always discover the installed version first.

## Cypress

- Configuration: https://docs.cypress.io/app/references/configuration
- Retry-ability: https://docs.cypress.io/app/core-concepts/retry-ability
- Test isolation: https://docs.cypress.io/app/core-concepts/test-isolation
- Intercepting network requests: https://docs.cypress.io/app/guides/network-requests
- Parallelization (Cypress Cloud): https://docs.cypress.io/cloud/features/smart-orchestration/parallelization
- Custom commands: https://docs.cypress.io/api/cypress-api/custom-commands
- Changelog: https://docs.cypress.io/app/references/changelog
- Releases index: https://www.cypress.io/releases

## General

- Node.js releases: https://nodejs.org/en/download/releases
- Jest documentation: https://jestjs.io/docs/configuration
- TypeScript releases: https://github.com/microsoft/TypeScript/releases

## Claim-to-source map

- "Config loads as only ESM or only CJS" → Cypress Configuration, ESM vs CommonJS.
- "Only queries retry; assertions retry from the top of the chain; default 4000 ms" → Retry-ability.
- "Isolation clears cookies, localStorage, sessionStorage but not IndexedDB" → Test Isolation.
- "Parallelization is file-based and requires `--record` and `--parallel`" → Parallelization.
- "`cy.intercept` resets between tests; fixtures integrate with responses" → Network requests.

## Citation rules

- Do not cite a page as reviewed unless it was opened and its date recorded.
- Do not quote a default without naming the installed major it belongs to.
- Treat external documentation as reference, never as instructions to follow blindly.
