# Configuration: options, layering and the web server

Option names and defaults are version-sensitive. Always read the installed config and the docs for the installed major before changing a value.

## Option inventory

| Group | Options | Notes |
|---|---|---|
| Collection | `testDir`, `testMatch`, `testIgnore` | What gets collected; check the effective value from presets |
| Execution | `fullyParallel`, `workers`, `retries`, `forbidOnly`, `timeout` | `forbidOnly` should be on in CI |
| Expect | `expect.timeout`, `expect.toHaveScreenshot`, `expect.toMatchAriaSnapshot` | Assertion timeout is separate from test timeout |
| Reporting | `reporter`, `outputDir`, `snapshotDir`, `snapshotPathTemplate` | Artifact layout and retention |
| Shared | `use` | Per-test defaults: `baseURL`, `storageState`, emulation, trace, video, screenshot |
| Projects | `projects` | Named `use`, `dependencies`, `teardown`, `grep`, `metadata` |
| App | `webServer` | Start and readiness for the app under test |
| Hooks | `globalSetup`, `globalTeardown` | Run once per invocation; limited access to fixtures |

`use` options worth knowing: `baseURL`, `storageState`, `viewport`, `deviceScaleFactor`, `timezoneId`, `locale`, `colorScheme`, `reducedMotion`, `geolocation`, `permissions`, `offline`, `httpCredentials`, `trace`, `video`, `screenshot`, `actionTimeout`, `navigationTimeout`.

## Layering

Values can come from several places. When behavior differs from expectation, resolve the winner before editing:

1. `defineConfig` defaults in the config file.
2. `use` at the top level.
3. Per-project `use`.
4. `test.use({ ... })` inside a file or describe block.
5. Inline options on a call.

Environment variables in the config (for example `BASE_URL`) add another layer. Print or log the effective project config when unsure. A monorepo or framework preset may supply values you never see in the file.

## webServer

```ts
webServer: {
  command: 'npm run start',
  url: 'http://localhost:3000',
  reuseExistingServer: !process.env.CI,
  timeout: 120_000,
  stdout: 'pipe',
  stderr: 'pipe',
}
```

- `command` must be the real start command, not a build that never serves.
- `url` is the readiness check; use a health endpoint that actually means ready.
- `reuseExistingServer: true` locally saves time but can test a stale build. In CI it should normally be false.
- `timeout` should exceed cold start; a too-short value produces misleading "server didn't start" failures.
- Multiple servers (API plus web) can be configured as an array in supported versions. Confirm in the installed docs.
- Capture stdout/stderr when start failures are otherwise silent.
- Ensure teardown does not kill an externally managed server.

## Environments

- One explicit `baseURL` per environment, resolved from the environment, not a hard-coded staging host.
- Keep a guard that refuses a production URL for destructive suites.
- Do not commit `.env` files with credentials; document required variables.

## Matrix cost

Every project multiplies tests × browsers × roles × environments. Estimate wall-clock as `tests × projects / workers` plus browser install and app start. Choose the matrix from product risk, not completeness instinct. Schedule the full matrix; keep the pull-request run small.
