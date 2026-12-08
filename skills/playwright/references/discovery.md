# Discovery: what Playwright is actually installed

Playwright advice fails most often at discovery. The same name covers a test runner, a library and four language bindings, and each has different APIs. Record the profile below before recommending anything.

## Profile to record

| Field | How to find it | Examples |
|---|---|---|
| Product | `package.json` dependencies; Python/Java/.NET manifests | `@playwright/test` (runner), `playwright` (library), `playwright-core` |
| Binding | Manifest and import style | TypeScript/JavaScript, Python, Java, .NET |
| Version | `npx playwright --version`; lockfile | e.g. 1.65.2 |
| Runtime | `engines`, CI image, `.nvmrc`, `python --version` | Node.js 22/24/26, Python, JVM, .NET |
| Config | `playwright.config.*`, framework preset | `testDir`, `use`, `projects`, `webServer` |
| Test layout | Directory tree | Specs, fixtures, page objects, helpers |
| Browsers | `playwright install` output, `PLAYWRIGHT_BROWSERS_PATH`, CI image | Chromium, Firefox, WebKit, branded channels |
| CI shape | Pipeline file | Shards, retries, reporter, artifact retention |
| App lifecycle | Scripts, env files | Start command and readiness URL |

## Runner versus library

- **Runner (`@playwright/test`)** gives fixtures (`page`, `context`, `request`), projects, workers, retries, reporters, `expect` with web-first assertions, and the `test`/`test.describe` structure. Most end-to-end guidance assumes this.
- **Library (`playwright`, `playwright-core`)** gives `chromium.launch()`, `browser.newContext()`, `page` objects and events, without a test runner or assertions. It is used inside scripts, other runners and custom harnesses.
- `playwright-core` does not download browsers; `playwright` does. A CI failure "browser not found" often means the wrong package or a missing install step.

Never paste runner fixtures into a library script, or library launch code into a spec, without checking which is installed.

## Binding differences

APIs are similar across bindings but not identical: naming conventions differ (camelCase versus snake_case), some newer features ship in TypeScript/JavaScript first, and the Python/Java/.NET docs are separate. If the project is Python, use the Python documentation for the installed version; do not translate a TypeScript option name literally.

## Version signals

- A major that predates a feature may lack it entirely. Confirm in the release notes for the installed major, not in the latest docs.
- `engines` may be looser than what is tested. Playwright 1.65.2 declares `>=20` but no longer tests Node.js 20; use 22, 24 or 26.
- Browser binaries are versioned with Playwright. A cached browser from another install can cause "executable doesn't exist" mismatches; reinstall for the installed version.
- The lockfile wins over `package.json` ranges. Read the resolved version.

## Child-selection matrix

| Signal in the request | Primary child | Cross-domain addition |
|---|---|---|
| "set up", projects, browsers, devices, base URL, web server, fixtures, login state, workers | `playwright-setup` | `testing-test-data`, `security-secrets` |
| "locator", "strict mode", "wait", "assert", "mock/stub this endpoint", upload, frame, dialog, clock | `playwright-flows` | `frontend-accessibility`, `testing-visual` |
| "trace", "video", "report", "shard", "retry", "timeout", "flake", "quarantine", "artifact" | `playwright-operations` | `observability`, `security-secrets` |
| "which journeys", "is E2E worth it", "suite too big" | `testing-end-to-end` / `testing` | `playwright` |
| "baseline screenshot", "responsive", "accessibility check" | `testing-visual` / `frontend-accessibility` | `playwright-flows` |

## Composition examples

- *"Add Playwright to our Vite app and cover login plus checkout."* Family entry first: discover runner and version, then `playwright-setup` for projects and auth, `playwright-flows` for the two journeys, `playwright-operations` for trace and CI, with `testing-end-to-end` consulted for journey choice.
- *"Our suite fails 5% on CI but passes locally."* `playwright-operations` for trace and classification, `playwright-setup` if auth or workers are shared, `playwright-flows` if the trace shows a race. Do not start by raising retries.
- *"Strict-mode violation on a Save button."* Narrow: `playwright-flows` only. No family-wide setup or CI work.
- *"Which checkout paths are critical?"* `testing-end-to-end`; Playwright is only the implementation detail.
