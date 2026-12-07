# Next.js testing sources

## When to load this reference

Load when a testing claim depends on a Next.js, Playwright or Testing Library version, when recording evidence for a test review, or when deciding whether an API exists in the installed version. Read the project's versions first; a source proves what the framework documents, not what the harness supports.

## 1. Primary sources

| Source | Supports | Date |
|---|---|---|
| [Testing](https://nextjs.org/docs/app/guides/testing) | Test types, async Server Component limitation, tool guides | Page last updated 2026-02-03; accessed 2026-12-07 |
| [Playwright with Next.js](https://nextjs.org/docs/app/guides/testing/playwright) | Setup, production build, CI, Cache Components and `instant()` | Page last updated 2026-12-02; accessed 2026-12-07 |
| [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) | Request/response contract, caching, async context params | Page last updated 2026-12-03; accessed 2026-12-07 |
| [Mutating Data](https://nextjs.org/docs/app/getting-started/mutating-data) | Server Functions, forms, revalidation, redirects, cookies | Page last updated 2026-10-14; accessed 2026-12-07 |
| [Authentication](https://nextjs.org/docs/app/guides/authentication) | Session and authorization paths to test | Page last updated 2026-12-03; accessed 2026-12-07 |
| [Playwright Best Practices](https://playwright.dev/docs/best-practices) | User-facing locators, web-first assertions, no arbitrary sleeps | Accessed 2026-12-07 |
| [Playwright Authentication](https://playwright.dev/docs/auth) | Storage state and setup projects | Accessed 2026-12-07 |
| [Playwright Trace Viewer](https://playwright.dev/docs/trace-viewer) | Failure diagnosis and artefacts | Accessed 2026-12-07 |
| [Playwright Continuous Integration](https://playwright.dev/docs/ci) | CI browsers, sharding and retries | Accessed 2026-12-07 |
| [Testing Library](https://testing-library.com/docs) | Component query and interaction principles | Accessed 2026-12-07 |
| [React `act`](https://react.dev/reference/react/act) | Async act and test environment | Accessed 2026-12-07 |

## 2. Version statements used in this skill

- The Next.js testing guide says some tools do not fully support async Server Components and recommends E2E over unit testing for async components. This is a tooling limitation, not a claim that async components are untestable.
- Next.js 15 introduced async `params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` with temporary synchronous compatibility; Next.js 16 removes synchronous access. Tests must await them on 16.
- Next.js 15+ types Route Handler context `params` as a Promise. A direct test must pass a promise on 15 and 16, and a plain object on 14 and earlier.
- Server Functions are stable in Next.js 14+; a Next.js 13 app does not have the same contract.
- `fetch` and Route Handler `GET` are not cached by default in Next.js 15+. Tests that assume implicit caching are testing an older version.
- Next.js 16 removes `next lint`; the CI gate must call ESLint or Biome directly.
- `@next/playwright`'s `instant()` helper is experimental and applies to Cache Components on Next.js 16. The fallback is a standard visible-shell assertion.
- Playwright's own version determines locator, trace and sharding APIs. Check the installed major before copying a config.

These are documentation facts, not claims about the installed project.

## 3. Claim-to-source map

| Claim | Source | Guard |
|---|---|---|
| Prefer E2E for async Server Components | *Testing* | The guide states a tool limitation; extract logic where possible |
| Run E2E against production code | *Playwright with Next.js* | Use `build` and `start`, not only `next dev` |
| Use role and label locators | *Playwright Best Practices* | A missing role is an accessibility defect |
| Do not use arbitrary waits | *Playwright Best Practices* | Use web-first assertions and specific responses |
| Auth uses storage state | *Playwright Authentication* | One state per role and tenant |
| Test 401/403 at the endpoint | *Authentication* and *Route Handlers* | Hidden UI is not authorization |
| Params are async on 15+ | *Route Handlers* | Pass a Promise in direct tests |
| Redirect throws control flow | *Mutating Data* | Assert and rethrow; do not swallow |
| `instant()` is experimental | *Playwright with Next.js* | Version-gate; keep a standard fallback |
| `next lint` is gone in 16 | *Version 16 guide* | Run ESLint or Biome directly |

## 4. How to use sources

1. Read the installed Next.js, React, runner and browser versions from the lockfile.
2. Match the guide to the installed major. Do not apply a 16 API to a 15 test.
3. Record the minimum version and fallback when a test depends on a version-specific helper.
4. Prefer observed project behaviour when documentation and the harness disagree, and report both.
5. Do not cite a flake rate, coverage percentage or runtime improvement that the project has not measured.
6. Date the check. Test guides and browser APIs change between releases.

## 5. What this skill does not source

- React component query, user-event and provider mechanics: use `react-testing`.
- Tool installation and configuration: use the tool's official documentation until the setup skill is ready.
- Overall test strategy and coverage policy: use `testing` (planned).
- Load, stress and property-based testing: use `testing-load` (planned) and `testing-property` (planned).
- Authorization design: use `nextjs-authentication`.
- Router or major-version migration: use `nextjs-migration`.

## 6. Maintenance note

Re-read the Next.js testing and Playwright guides when Next.js, React, Playwright or the runner changes major, and whenever the project upgrades. Update the version statements and the fallback column before changing test helpers.

## Sources

- Next.js, *Testing* (page last updated 2026-02-03), *Playwright with Next.js* (page last updated 2026-12-02), *Route Handlers* (page last updated 2026-12-03), *Mutating Data* (page last updated 2026-10-14) and *Authentication* (page last updated 2026-12-03), accessed 2026-12-07: https://nextjs.org/docs/app/guides/testing and https://nextjs.org/docs/app/guides/testing/playwright and https://nextjs.org/docs/app/getting-started/route-handlers and https://nextjs.org/docs/app/getting-started/mutating-data and https://nextjs.org/docs/app/guides/authentication
- Playwright, *Best Practices*, *Authentication*, *Trace Viewer* and *Continuous Integration*, accessed 2026-12-07: https://playwright.dev/docs/best-practices and https://playwright.dev/docs/auth and https://playwright.dev/docs/trace-viewer and https://playwright.dev/docs/ci
- Testing Library, documentation, accessed 2026-12-07: https://testing-library.com/docs
- React, *`act`*, accessed 2026-12-07: https://react.dev/reference/react/act
