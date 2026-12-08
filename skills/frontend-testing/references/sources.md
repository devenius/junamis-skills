# Frontend testing sources

## When to load this reference

Load when checking a runner API, locator or assertion behavior, accessibility rule scope, test-size vocabulary or a version-dependent claim before citing it.

## Runner and query documentation

| Source | Supports | Status |
|---|---|---|
| [Playwright best practices](https://playwright.dev/docs/best-practices) | Isolation, web-first assertions, auth, test independence | Living document, checked 2026-12-08 |
| [Playwright locators](https://playwright.dev/docs/locators) | Role, label, text and test-id locators | Living document, checked 2026-12-08 |
| [Playwright test configuration](https://playwright.dev/docs/test-configuration) | Projects, workers, sharding, retries, timeouts | Living document, checked 2026-12-08 |
| [Playwright authentication](https://playwright.dev/docs/auth) | Storage state and setup projects | Living document, checked 2026-12-08 |
| [Playwright visual comparisons](https://playwright.dev/docs/test-snapshots) | Screenshot assertions and baselines | Living document, checked 2026-12-08 |
| [Playwright trace viewer](https://playwright.dev/docs/trace-viewer) | Failure artifacts and timeline | Living document, checked 2026-12-08 |
| [Vitest features](https://vitest.dev/guide/features) | Component and browser mode, mocking, coverage | Living document, checked 2026-12-08 |
| [Testing Library queries](https://testing-library.com/docs/queries/about/) | Role, label and text query priority | Living document, checked 2026-12-08 |

## Accessibility sources

| Source | Supports | Status |
|---|---|---|
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Success criteria and conformance | W3C Recommendation 12 December 2024 |
| [How to Meet WCAG](https://www.w3.org/WAI/WCAG22/quickref/) | Practical techniques per criterion | Living document |
| [Accessible Name Computation 1.2](https://www.w3.org/TR/accname-1.2/) | How names are computed | W3C specification |
| [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) | Keyboard patterns for widgets | Living document |
| [axe-core](https://github.com/dequelabs/axe-core) | Automated rule set and limits | Living repository, checked 2026-12-08 |

## Test strategy sources

| Source | Supports | Status |
|---|---|---|
| [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) | Level selection and cost | Living article, checked 2026-12-08 |
| [Test Sizes](https://testing.googleblog.com/2010/12/test-sizes.html) | Small, medium and large test vocabulary | 2010 article, checked 2026-12-08 |

## Version statements used in this skill

- Playwright 1.65.2 is a reference anchor, not an installed-version claim. Config keys, browser versions, trace formats and locator APIs change by major.
- MSW 3.0.9 is a reference anchor for request-level mocking; the installed major determines handler and setup APIs.
- Vitest browser mode and component testing depend on the installed Vitest major and the project's transform setup.
- React 19.3.1 is an orientation point only. Component test behavior depends on the installed React, renderer and framework.
- Automated accessibility rules cover a subset of WCAG. Conformance requires manual and assistive-technology review.
- Screenshot comparison results depend on browser, platform, fonts, device scale and animation state.

## How to use sources

1. Read the installed runner and framework documentation before using a version-specific API.
2. Prefer role and accessible-name guidance from Playwright and Testing Library, and widget patterns from the WAI APG.
3. Treat a scanner pass as evidence of a subset, not conformance.
4. Record the access date for living documents.
5. When a runner behavior is uncertain, reproduce it in the project's actual environment rather than asserting from memory.

## Related authorities

- Portfolio and level strategy: `testing`.
- Journey ranking and isolation: `testing-end-to-end`.
- Visual baseline policy: `testing-visual`.
- Synthetic data lifecycle: `testing-test-data`.
- Accessibility standard: `frontend-accessibility`.
- CI topology and gates: `devops-ci-cd`.
- React and Next.js testing detail: `react-testing`, `nextjs-testing`.

## Sources

All external pages linked in this reference were opened on 2026-12-08. The Date column above records the publisher's last-updated date where provided.
