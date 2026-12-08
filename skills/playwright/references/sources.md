# Sources

Checked 2026-12-08. Treat these as anchors for the installed version, not as a promise that the target project uses them.

## Versions verified

| Component | Version | Evidence |
|---|---|---|
| Playwright (`@playwright/test`) | 1.65.2 | npm registry `latest` metadata |
| Node.js | 26.14.0 LTS "Lithium" | Node distribution index (released 2026-11-30) |
| Bundled browsers in Playwright 1.65 | Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2 | Playwright 1.65 release notes |

Node.js lines still maintained at the check date include 26.x (Lithium, Active LTS), 24.x (Krypton, LTS) and 22.x (Jod, LTS). Playwright 1.65 no longer tests Node.js 20.

## Official Playwright sources

| Topic | URL |
|---|---|
| Release notes | https://playwright.dev/docs/release-notes |
| Installation and system requirements | https://playwright.dev/docs/intro |
| Best practices | https://playwright.dev/docs/best-practices |
| Test configuration | https://playwright.dev/docs/test-configuration |
| Projects | https://playwright.dev/docs/test-projects |
| Authentication | https://playwright.dev/docs/auth |
| Locators | https://playwright.dev/docs/locators |
| Actionability | https://playwright.dev/docs/actionability |
| Network | https://playwright.dev/docs/network |
| Trace viewer | https://playwright.dev/docs/trace-viewer |
| Reporters | https://playwright.dev/docs/test-reporters |
| Sharding | https://playwright.dev/docs/test-sharding |
| Retries | https://playwright.dev/docs/test-retries |
| Timeouts | https://playwright.dev/docs/test-timeouts |
| Parallelism | https://playwright.dev/docs/test-parallel |
| Debugging | https://playwright.dev/docs/debug |
| Browsers | https://playwright.dev/docs/browsers |

## Package and runtime sources

| Topic | URL |
|---|---|
| Playwright npm metadata | https://registry.npmjs.org/@playwright/test/latest |
| Node.js release index | https://nodejs.org/dist/index.json |
| Node.js release schedule | https://nodejs.org/en/about/previous-releases |
| Playwright repository | https://github.com/microsoft/playwright |

## Caveats

- The docs site shows the latest major by default. For an older installed major, switch the docs version or read the release notes for that version.
- Browser versions ship with Playwright and change every release; do not hard-code them into project advice.
- Bindings other than Node.js have separate documentation under `/python`, `/java` and `/dotnet`.
- Version numbers here are check-date anchors. The project's lockfile and `playwright --version` output are authoritative for the target.
