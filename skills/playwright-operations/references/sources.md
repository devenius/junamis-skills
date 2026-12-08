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
| Trace viewer | https://playwright.dev/docs/trace-viewer |
| Trace viewer intro | https://playwright.dev/docs/trace-viewer-intro |
| Reporters | https://playwright.dev/docs/test-reporters |
| Sharding | https://playwright.dev/docs/test-sharding |
| Retries | https://playwright.dev/docs/test-retries |
| Timeouts | https://playwright.dev/docs/test-timeouts |
| Annotations | https://playwright.dev/docs/test-annotations |
| Parallelism and locks | https://playwright.dev/docs/test-parallel |
| UI mode | https://playwright.dev/docs/test-ui-mode |
| Debugging tests | https://playwright.dev/docs/debug |
| Command line | https://playwright.dev/docs/test-cli |
| CI introduction | https://playwright.dev/docs/ci-intro |
| Docker | https://playwright.dev/docs/docker |
| Best practices | https://playwright.dev/docs/best-practices |
| Release notes | https://playwright.dev/docs/release-notes |

## Package and runtime sources

| Topic | URL |
|---|---|
| Playwright npm metadata | https://registry.npmjs.org/@playwright/test/latest |
| Node.js release index | https://nodejs.org/dist/index.json |
| Node.js release schedule | https://nodejs.org/en/about/previous-releases |

## Caveats

- Trace modes, reporter options and video modes change by major; the installed docs are authoritative.
- The docs site defaults to the latest major.
- CI vendors differ; this skill describes the shape, not a vendor's YAML.
- These are check-date anchors, not claims about the target project.
