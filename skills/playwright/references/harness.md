# Harness: the shape of a Playwright test run

Family-level summary of how a run is composed. Exact options and defaults belong to `playwright-setup`; this file is for deciding what to inspect.

## Anatomy

A Playwright Test run is a set of **projects**, each with a **browser** (or device emulation) and `use` options. Tests run in **workers**; each test gets a fresh **browser context** and **page** by default. Fixtures provide and tear down those resources. Authentication is usually a **setup project** that writes a `storageState` file consumed by later projects.

```
config
 └─ projects[] (use: browser, baseURL, storageState, viewport, timezone…)
     └─ workers
         └─ test
             └─ context (fresh per test)
                 └─ page
```

Knowing this hierarchy prevents the common mistake of treating a test, a context and a browser as the same isolation boundary.

## What to inspect

- **Authoritative config.** Which file loads, and whether a monorepo/framework preset supplies defaults that override your reading.
- **`testDir`, `testMatch`, `testIgnore`.** Which files are actually collected.
- **`baseURL` and environment.** Per project or global; where the value comes from.
- **`webServer`.** Whether the app is started by Playwright, reused, or external; readiness URL.
- **Projects and dependencies.** Browser/device/role/environment multiplication, setup and teardown projects.
- **`use` options.** `storageState`, viewport, locale, timezone, permissions, `httpCredentials`, `trace`, `video`, `screenshot`.
- **Workers and retries.** `fullyParallel`, worker count, retry policy.
- **Reporters and `outputDir`.** Where artifacts land and how long they are kept.

## Isolation model

- A fresh context per test is the default and the reason tests can run in parallel. Cookies, localStorage, IndexedDB and route handlers do not leak between tests that each get a context.
- A worker-scoped fixture (for example a logged-in account or a server) persists across tests in that worker. It is shared state and must be designed for it.
- Sharing a `page` or `context` between tests creates order dependence. Avoid it.
- Parallel workers still share the environment, database and accounts. Unique data per worker is usually the real fix.

## Auth state

- Setup project logs in once, saves state (`context.storageState({ path })` or equivalent), later projects set `storageState`.
- One state per role and environment. Do not mutate one admin account across many workers.
- State expires. Treat "redirected to login mid-test" as an expiry or environment problem, not a locator problem.
- State files are credentials: gitignore them, scope them, rotate accounts.

## Environment layering

Config, `use` per project, environment variables and fixtures can all set a value. When behavior differs from expectation, determine which layer wins before editing. Keep timezone, locale, fonts and viewport aligned with CI when assertions depend on them.

## Where the children take over

- `playwright-setup` owns projects, matrix, fixtures, auth, isolation and `webServer`.
- `playwright-flows` owns what happens inside a test body.
- `playwright-operations` owns how runs are sharded, retried, reported and retained.

If the harness is wrong, flow advice will not fix it. Establish the run shape first.
