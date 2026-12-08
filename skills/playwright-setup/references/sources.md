# Sources

Checked 2026-12-08.

## Versions verified

| Component | Version | Evidence |
|---|---|---|
| Playwright (`@playwright/test`) | 1.65.2 | npm registry `latest` metadata |
| Node.js | 26.14.0 LTS "Lithium" | Node distribution index (2026-11-30) |

Playwright 1.65 no longer tests Node.js 20; use 22, 24 or 26. The package `engines` field still reads `>=20`, so the lockfile and CI image are better evidence than the range alone.

## Official Playwright sources

| Topic | URL |
|---|---|
| Test configuration | https://playwright.dev/docs/test-configuration |
| Configuration `use` options | https://playwright.dev/docs/test-use-options |
| Projects | https://playwright.dev/docs/test-projects |
| Authentication | https://playwright.dev/docs/auth |
| Isolation / browser contexts | https://playwright.dev/docs/browser-contexts |
| Fixtures | https://playwright.dev/docs/test-fixtures |
| Parallelism | https://playwright.dev/docs/test-parallel |
| Web server | https://playwright.dev/docs/test-webserver |
| Emulation | https://playwright.dev/docs/emulation |
| Browsers | https://playwright.dev/docs/browsers |
| TypeScript | https://playwright.dev/docs/test-typescript |
| Release notes | https://playwright.dev/docs/release-notes |
| Best practices | https://playwright.dev/docs/best-practices |

## Package and runtime sources

| Topic | URL |
|---|---|
| Playwright npm metadata | https://registry.npmjs.org/@playwright/test/latest |
| Node.js release index | https://nodejs.org/dist/index.json |
| Node.js release schedule | https://nodejs.org/en/about/previous-releases |

## Caveats

- The docs site defaults to the latest major; switch versions for an older install.
- Device descriptor names and `use` options change between releases.
- Bindings other than Node.js have separate documentation.
- These are check-date anchors, not claims about the target project.
