# Sources

Checked 2026-12-08.

## Versions verified

| Component | Version | Evidence |
|---|---|---|
| Playwright (`@playwright/test`) | 1.65.2 | npm registry `latest` metadata |
| Node.js | 26.14.0 LTS "Lithium" | Node distribution index (2026-11-30) |

Playwright 1.65 no longer tests Node.js 20; use 22, 24 or 26.

## Official Playwright sources

| Topic | URL |
|---|---|
| Locators | https://playwright.dev/docs/locators |
| Other locators | https://playwright.dev/docs/other-locators |
| Auto-waiting / actionability | https://playwright.dev/docs/actionability |
| Assertions | https://playwright.dev/docs/test-assertions |
| Network | https://playwright.dev/docs/network |
| Mock APIs | https://playwright.dev/docs/mock |
| Page API | https://playwright.dev/docs/api/class-page |
| Locator API | https://playwright.dev/docs/api/class-locator |
| Frames | https://playwright.dev/docs/frames |
| Dialogs | https://playwright.dev/docs/dialogs |
| Downloads | https://playwright.dev/docs/downloads |
| Clock | https://playwright.dev/docs/clock |
| Screenshots | https://playwright.dev/docs/screenshots |
| Visual comparisons | https://playwright.dev/docs/test-snapshots |
| Aria snapshots | https://playwright.dev/docs/aria-snapshots |
| Best practices | https://playwright.dev/docs/best-practices |
| Release notes | https://playwright.dev/docs/release-notes |

## Adjacent standards

| Topic | URL |
|---|---|
| ARIA Authoring Practices | https://www.w3.org/WAI/ARIA/apg/ |
| MDN AbortSignal | https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal |

## Package and runtime sources

| Topic | URL |
|---|---|
| Playwright npm metadata | https://registry.npmjs.org/@playwright/test/latest |
| Node.js release index | https://nodejs.org/dist/index.json |

## Caveats

- The docs site defaults to the latest major; switch versions for an older install.
- Locator and assertion APIs are added across minors; confirm in the installed version.
- Bindings other than Node.js have separate documentation.
- Browser behavior differs by engine; a passing Chromium run is not a WebKit run.
