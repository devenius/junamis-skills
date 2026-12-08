---
name: playwright-setup
description: "Configure the Playwright Test harness: install browsers, shape playwright.config, define projects and a browser/device matrix, set baseURL and webServer, compose fixtures, generate per-role auth state, align emulation, and size workers for isolation. Use when tests pass alone but fail in parallel, when storage state expires, or when projects, environments and CI settings must be established. Does not teach locator mechanics or trace/flake operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: playwright
  category: testing-quality
  kind: capability
---

# Playwright setup: projects, auth and isolation

The harness decides what a test run actually is: which browsers, which environments, which identity, how many workers and what each test inherits. Most "Playwright is flaky" reports are harness problems: shared auth state, a stale server, a matrix nobody sized, or a worker count above what the app can take. Get the run shape right before touching a locator.

## Purpose and activation

Activate when the task is to:

- install Playwright and its browsers, or explain the install model;
- write or review `playwright.config.ts` and its core options;
- define projects for browsers, devices, roles or environments;
- set `baseURL`, `webServer` and environment layering;
- design fixtures, including worker-scoped resources and cleanup;
- log in once and reuse `storageState` across tests or roles;
- align viewport, timezone, locale, permissions and color scheme with CI;
- explain why tests pass alone but fail under parallel workers;
- set up TypeScript types and project references.

Outcome: an explicit config, a justified project matrix, per-role auth state, isolation that survives parallel workers, and a command that demonstrates it.

## When not to use

- Locators, waiting, assertions or network interception inside a test: use `playwright-flows`.
- Traces, sharding, retries, reporters for CI, flake classification: use `playwright-operations` (config keys are shared, but the policy belongs there).
- Choosing which journeys or roles deserve coverage: use `testing-end-to-end` or `testing`.
- Designing users, tenants and cleanup data: use `testing-test-data`.
- Secret storage, rotation and redaction policy: use `security-secrets`.
- The app's start command or environment configuration is broken: use `frontend` or the deployment skill.
- Cypress or Selenium configuration: use that tool's skill.

## Project discovery

Record before editing:

1. **Runner and version.** `@playwright/test` versus the library; `npx playwright --version`; Node.js version from `engines`/CI.
2. **Config location and layering.** Root or package-level config, monorepo presets, environment variables, per-project overrides.
3. **Test layout.** `testDir`, naming, fixtures, page objects, setup files.
4. **App lifecycle.** Start command, readiness URL, ports, env files, whether a server is already running.
5. **Environments.** Local, preview, staging, ephemeral; `baseURL` per project; credentials source.
6. **Auth model.** Login methods, MFA, roles, tenants, session lifetime, existing helpers.
7. **CI shape.** Workers, shards, retries, reporters, artifact retention, browser install cost.
8. **Constraints.** TypeScript or JavaScript, framework preset, package manager, approval for destructive tests.

If browsers cannot be installed or credentials are missing, record that before proposing config.

## Workflow

1. **Install deliberately.** `npx playwright install --with-deps` for browsers plus OS dependencies; add only the browsers the matrix needs. Confirm the installed version matches the lockfile.
2. **Start from the real config.** Read the effective config, not the docs default. Keep secrets in the environment, never in the file.
3. **Define the matrix.** Choose browsers, devices and environments from product requirements. Prefer one fast browser for pull requests and the full matrix for scheduled or pre-release runs. Every added project multiplies cost.
4. **Set the app lifecycle.** `webServer` with `command`, a readiness `url`, a sensible `timeout`, and `reuseExistingServer` only where a stale build cannot mislead (typically local, not CI).
5. **Establish isolation.** Fresh context per test, unique data per worker, fixture cleanup, no shared mutable account.
6. **Design auth.** One setup project per role/environment writes state outside the repository; later projects depend on it and set `storageState`. Prefer API login when UI login is not the subject.
7. **Compose fixtures.** Use `test.extend` for typed setup with cleanup after `use()`; mark shared resources `{ scope: 'worker' }` deliberately.
8. **Align emulation.** Pin viewport, timezone, locale, color scheme and permissions where assertions depend on them, and keep local and CI consistent.
9. **Verify one test, then the matrix.** Run one project with one worker, inspect the state actually used, then run the affected projects at the intended worker count.
10. **Report.** State config path, projects, auth strategy, worker count, command and what was skipped.

## Configuration baseline

A minimal shape, version-sensitive:

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }], ['junit', { outputFile: 'results.xml' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/user.json' },
      dependencies: ['setup'],
    },
  ],
});
```

This is illustrative. Confirm option names, defaults and device descriptors against the installed version. `devices` names come from the installed release; do not assume a descriptor exists.

## Projects and matrix

| Dimension | Add a project when | Cost control |
|---|---|---|
| Browser | Cross-browser behavior is a product risk | Full matrix on schedule; one browser per PR |
| Device | Mobile layout or touch matters | Emulate a few representative devices |
| Role | Permission differences must be exercised | Setup project per role, not a login per test |
| Environment | Local/staging/preview differ | One environment per CI job, explicit `baseURL` |
| Language/locale | i18n is shipped | Pin locale and timezone, not a full Cartesian product |

`dependencies` order setup before consumers; `teardown` cleans up after. A failed setup should be recognizable as setup, not reported as dozens of test failures. Keep project names meaningful.

## Authentication and state

- A setup project logs in and writes state with `await page.context().storageState({ path })`.
- State is a credential: gitignore the directory, scope it per environment and role, rotate test accounts, never upload it as an artifact.
- State expires. Record lifetime, verify a stale-state failure is a redirect, and refresh in setup rather than mid-test.
- Cookies versus origin storage: some apps use localStorage or IndexedDB; `storageState` captures cookies and origin storage, not every browser store.
- API/token injection can be faster and more stable than UI login; keep the UI login test separate if login itself is a risk.
- Do not disable authentication in the app under test to make setup easy.

## Fixtures and isolation

- `test.extend({ ... })` creates typed fixtures; cleanup runs after `use()` returns.
- Default fixtures are test-scoped. `{ scope: 'worker' }` shares across tests in a worker; only for resources that are safe to share (a server, a read-only client, a pool).
- `auto: true` fixtures run for every test, including ones that do not use them; use sparingly.
- Option fixtures `[defaultValue, { option: true }]` can be overridden with `test.use()` per file or project.
- Prefer fixtures over `beforeEach` globals: they compose, type and tear down.
- A shared `page` or `context` between tests leaks cookies, storage and routes. Do not do it.

## Emulation and environment

Pin `viewport`, `deviceScaleFactor`, `timezoneId`, `locale`, `colorScheme`, `reducedMotion`, `geolocation`, `permissions`, `offline` and `httpCredentials` when assertions depend on them. A CI image with different fonts, timezone or locale is a classic "works locally" cause. Keep secrets out of `use` values that get logged.

## TypeScript setup

Playwright ships its own types. Keep `@playwright/test` in `devDependencies`, include a `tsconfig.json` compatible with the project, and let the runner transpile tests (no separate build step). Type fixtures by extending the base test. If a class-field initializer reads a constructor parameter, check `useDefineForClassFields` against the target: Playwright 1.65 follows `tsconfig.json` like `tsc`, which can break page-object field initialization.

## Failure modes and safety

| Failure | Detection | Recovery |
|---|---|---|
| Committed `storageState` or tokens | File tracked, artifact uploaded | Gitignore, rotate, regenerate |
| One shared account mutated in parallel | Permission/data races | Per-worker users or tenants |
| State expires mid-run | Redirect to login | Shorter setup scope, refresh, verify expiry |
| `reuseExistingServer` in CI | Testing an old build | Disable in CI |
| `baseURL` mismatch | Tests hit the wrong deployment | Resolve environment explicitly |
| Workers above capacity | Timeouts that look like product bugs | Lower workers, measure |
| Shared page/context | Order dependence | Fresh context per test |
| Colliding seeded data | Passes alone, fails together | Unique per run/worker |
| Setup failure reported as test failure | Many red tests, one cause | Separate setup project, clear reporting |
| Auth disabled in app | Real gate never exercised | Keep a login/denial test |
| Secrets in config or logs | Credentials in repo or output | Environment variables, redaction |

Stop and report a blocker if browser installation, the app server or credentials are unavailable. Never claim a project passed if it was skipped or only partially run.

## Verification and completion criteria

- `npx playwright install --with-deps` succeeds for the needed browsers.
- `npx playwright test --list` shows the expected projects and tests.
- One project, one worker: `npx playwright test <spec> --project=<name> --workers=1`.
- The affected matrix at CI worker count.
- A forced stale-state or wrong-`baseURL` run fails for the expected reason.
- Inspect the trace or state file to confirm the identity and origin actually used.

Complete when the config is explicit, each project has a purpose, auth state is per role and outside the repo, tests are parallel-safe, emulation matches CI where it matters, and the commands and results are recorded.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `playwright` | The task is broad or the child is not yet clear | Family routing |
| `playwright-flows` | Harness is correct and the interaction is the problem | Locator/assertion technique |
| `playwright-operations` | Traces, sharding, retries and CI evidence | Run operations |
| `testing-end-to-end` | Which journeys and roles justify the matrix | Journey selection |
| `testing-test-data` | Per-worker users, tenants and cleanup | Data lifecycle |
| `frontend` | App start/build/environment behavior | Application ownership |
| `security` / `security-secrets` | Credential and state-file handling | Secret policy |
| `authentication-authorization` | Roles, sessions and denial paths are being designed | Authorization model |
| `devops-deployment` / `devops-ci-cd` | CI services, secrets and artifact retention | Pipeline ownership |

Do not duplicate locator mechanics, journey selection or generic CI guidance.

## External recommendations

None applies beyond the family entry. No auth helper, fixture package, cloud grid or reporter plugin is assumed. Use the official Playwright documentation for the installed major.

## Sources

- Playwright, *Test configuration* (checked 2026-12-08): https://playwright.dev/docs/test-configuration
- Playwright, *Projects* (checked 2026-12-08): https://playwright.dev/docs/test-projects
- Playwright, *Authentication* (checked 2026-12-08): https://playwright.dev/docs/auth
- Playwright, *Isolation* (browser contexts; checked 2026-12-08): https://playwright.dev/docs/browser-contexts
- Playwright, *Fixtures* (checked 2026-12-08): https://playwright.dev/docs/test-fixtures
- Playwright, *Web server* (checked 2026-12-08): https://playwright.dev/docs/test-webserver
- Playwright, *Emulation* (checked 2026-12-08): https://playwright.dev/docs/emulation
- Playwright, *Browsers* (checked 2026-12-08): https://playwright.dev/docs/browsers
- Playwright, *TypeScript* (checked 2026-12-08): https://playwright.dev/docs/test-typescript
- Playwright, *Release notes* (1.65 behavior; checked 2026-12-08): https://playwright.dev/docs/release-notes
- `@playwright/test` 1.65.2, npm registry (checked 2026-12-08): https://registry.npmjs.org/@playwright/test/latest
- Node.js release index, 26.14.0 LTS "Lithium" (checked 2026-12-08): https://nodejs.org/dist/index.json

Version caveat: option names and defaults change by major. Discover the installed Playwright version before applying any snippet.

## Reference map

| File | Load when |
|---|---|
| [Configuration](references/configuration.md) | Option inventory, environment layering and webServer behavior |
| [Projects and auth](references/projects-auth.md) | Browser/device/role matrix, dependencies, storage state and expiry |
| [Isolation](references/isolation.md) | Contexts, fixtures, worker-scoped resources and parallel data |
| [Failure modes](references/failure-modes.md) | Stale state, wrong environment, worker collisions and precedence |
| [Sources](references/sources.md) | Checking a version, date or official claim before citing it |
