# Failure modes and recovery

Diagnostics for `vite-testing`. Load when tests cannot import app code, run in the wrong environment, mock incorrectly or report misleading coverage.

## Diagnose in order

1. **Which config file.** `vitest.config.*` versus `vite.config.*`; `--config`; `process.env.VITEST` branches.
2. **Versions.** Vitest, Vite, coverage package, `jsdom`/`happy-dom`, Node.
3. **Environment.** Global setting, per-file comment, Browser Mode.
4. **Globals and types.** `test.globals`, tsconfig `types`.
5. **Mock state.** Hoisting, factory, cleanup between tests.
6. **Coverage.** Provider, include, thresholds.
7. **The test itself.** Assertion quality.

## Symptom table

### Aliases or plugins missing in tests

- A `vitest.config.*` exists and overrides `vite.config.*`, so Vite options are ignored.
- Fix: merge with `mergeConfig`, or move `test` into the Vite config and keep one file.
- Verify by logging `config.resolve.alias` in a setup file once.

### `window is not defined`

- The code or a dependency needs a DOM but the environment is `node`.
- Add `// @vitest-environment jsdom` (or `happy-dom`) to that file, or set the environment for a DOM project.
- Do not switch the whole suite to `jsdom` for one file.

### DOM present in server tests

- Blanket `environment: 'jsdom'` hides code that should not touch the browser.
- Move the DOM tests into their own project or file-level comments and keep server tests in `node`.

### `unknown extension .css` from a dependency

- The dependency's import chain includes CSS or assets that Vitest cannot resolve.
- Inline every package in the chain with `server.deps.inline`.

### `describe`/`it` unknown to TypeScript

- Globals are enabled but `vitest/globals` is not in `tsconfig` `types`.
- Or globals are off and the test forgot to import from `vitest`. Prefer the import.

### Mock not applied

- The factory references a top-level variable that is not hoisted; use `vi.hoisted`.
- The path does not match the import specifier exactly.
- The mock is in a different file from the import.
- Assert that the real implementation did not run, not just that the mock has calls.

### Mock leaks between tests

- A spy or stubbed global survived. Set `restoreMocks: true` or restore in `afterEach`.
- Reordering tests changes results, which is the signature of a leak.

### Fake timers hang async code

- Timers stayed fake across an `await`. Restore in `afterEach` and advance deliberately.
- Mixing real `setTimeout` sleeps with fake timers deadlocks.

### Browser Mode cannot connect

- Provider package missing, wrong `instances`, or the fixture URL is not served.
- Vitest 5.1 fails fast instead of waiting forever; read the connection error.
- Check headless/CI browser installation separately.

### Coverage is high but the code is untested

- Assertion-free tests execute code. Add expectations.
- Imported-by-accident files count as covered. Add direct tests or exclude them.

### Coverage misses files

- Default report includes only imported files. Set `coverage.include` to source globs.
- Thresholds then measure the right set.

### Mixed unit and e2e command

- One script starts servers and browsers for everything, making the suite slow and flaky.
- Split commands and use `test.projects` only for related Vitest suites. Route real flows to Playwright.

### Version mismatch

- Vitest, Vite and coverage packages are coupled. Align them and re-read the migration guide for the major.

## Unsafe shortcuts to refuse

- Disabling isolation or retrying until green to hide flake.
- Raising timeouts without identifying the hung resource.
- `--update` on snapshots without reviewing the diff.
- Mocking the module under test.
- Reporting a coverage number from a different command than the one run.

## Reporting blocked or unverified work

State `blocked` or `unverified`, include the config source, environment, versions and the exact failing test output, and name the smallest next check. A skipped browser test is not a pass.
