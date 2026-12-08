---
name: vite-testing
description: "Use for Vitest work inside a Vite project: vitest.config.* versus vite.config test field, environment selection (node, jsdom, happy-dom, edge-runtime), globals versus explicit imports, mocking with vi, coverage providers and thresholds, Browser Mode, and separating unit, component and end-to-end suites. Activate when tests cannot import app code, run in the wrong environment, mock incorrectly, or report misleading coverage. Defers generic test strategy to testing skills and build output to vite-builds."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vite
  category: web-frontend
  kind: capability
---

# Vitest in a Vite project

## Purpose and activation

Outcome: a test setup whose config source, environment, global policy, mock boundaries, coverage provider and suite split are explicit and verified, so a green run means the intended code ran in the intended environment.

Activate this skill when:

- `vitest` must be configured in a Vite project, or a `vitest.config.*` shadows `vite.config.*` unexpectedly.
- A test fails to import app code, CSS or an asset, or `window`/`document` is missing (or wrongly present).
- You must choose between `jsdom`, `happy-dom`, `node` or `edge-runtime`, or between Node and Browser Mode.
- Globals are enabled and TypeScript or isolation is suffering.
- Mocking is unclear: module mocks, spies, fake timers, hoisting or cleanup between tests.
- Coverage is enabled and you must choose a provider, scope it, or set a threshold.
- Unit, component and end-to-end suites are mixed in one command and need separating.

Do not activate for generic test-strategy, fixture or CI design (`testing*`), for production build output (`vite-builds`), or for dev-server/env config (`vite-configuration`).

## When not to use

- **Test pyramid, what to test, fixtures, flake policy, CI gating.** Use `testing`, `testing-unit`, `testing-integration`.
- **End-to-end browser flows against a running app.** Use `testing-end-to-end` and the `playwright` family; Vitest is not an e2e runner.
- **Build targets, chunking, sourcemaps, library mode.** Use `vite-builds`.
- **`server.proxy`, `.env`, aliases, plugin order.** Use `vite-configuration`.
- **Broad "set up testing" decisions across frameworks.** Use the `vite` family entry or `frontend-testing`.
- **Framework component-test harness specifics** (Vue Test Utils, React Testing Library). Use the framework testing skill; this skill owns the Vitest layer.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `vitest`, `vite`, the coverage package, `jsdom`/`happy-dom`, and Node. Vitest 5 requires Vite ≥6.4.0 and Node ≥22.12.0. |
| Config source | `vitest.config.*` (overrides Vite config) or a `test` field in `vite.config.*`; `--config`; `process.env.VITEST` branches. |
| Environment | `test.environment`, per-file `@vitest-environment`, `environmentOptions`, and whether any test uses Browser Mode. |
| Globals | `test.globals`, `tsconfig` `types`, and whether tests import from `vitest` explicitly. |
| Mocking | `vi.mock`/`vi.fn`/`vi.spyOn`, `setupFiles`, `clearMocks`/`mockReset`/`restoreMocks`, fake timers. |
| Coverage | `test.coverage.provider`, `include`/`exclude`, thresholds, and where the report is consumed. |
| Suite split | `test.include`/`exclude`, `test.projects`, and which command CI runs. |
| Acceptance | The observable: a failing test that should pass, a passing test that should fail, a coverage number, a browser run. |

If the Vitest major or the Vite version it runs against cannot be established, stop before quoting options.

## Workflow

1. **State the outcome.** Which suite, which environment, and what a green run must prove.
2. **Discover.** Fill the table. Run the existing suite and record failures, warnings and timing.
3. **Classify.** Environment, config source, globals, mocking, coverage, browser, or suite separation.
4. **Bound.** Move strategy to `testing*` and build concerns to `vite-builds`.
5. **Configure the smallest thing.** One change at a time; prefer per-file environment comments over a global switch.
6. **Write or fix a test that fails for the right reason.** A test that passes for the wrong reason is worse than none.
7. **Run the narrow command**, then the full suite. Record exact commands and results.
8. **Report.** State the config source, environment, mock cleanup, coverage evidence and what was not run.

### Choosing the environment

| Environment | Use when | Cost |
|---|---|---|
| `node` (default) | Pure logic, server code, utilities | Fastest; no DOM |
| `jsdom` | Code needs a DOM and broad browser API emulation | Slower; heavy |
| `happy-dom` | DOM needed and speed matters, with a narrower API surface | Faster than jsdom but less complete |
| `edge-runtime` | Code targets an edge runtime | Requires `@edge-runtime/vm` |
| Browser Mode | You need a real browser, real events or component rendering | Separate setup via `test.projects`, not an environment |

Choose the lightest environment that can run the code. A DOM environment hides server-side bugs and slows suites; use it only for code that touches the DOM.

## Correctness, security and operations

**Correctness**

- `vitest.config.*` **overrides** rather than merges `vite.config.*`. If both exist, all Vite options in `vite.config.*` are ignored unless merged explicitly with `mergeConfig`.
- Without an explicit `--config`, Vitest looks for `vitest.config.*` first and `vite.config.*` second. Know which one CI uses.
- Environment names are `node`, `jsdom`, `happy-dom` and `edge-runtime`. `browser` is **not** an environment; Browser Mode is configured through projects.
- A per-file `// @vitest-environment jsdom` comment is more precise than a global switch.
- Module mocks are hoisted above imports. Reference variables shared with the factory through `vi.hoisted`, not ordinary top-level variables.
- Mock cleanup is not automatic unless configured. Choose `clearMocks`, `mockReset` or `restoreMocks` deliberately; a leaked mock makes a later test pass or fail for the wrong reason.
- `test.globals` is off by default. Enabling it injects `describe`/`it`/`expect`; explicit imports are clearer and need no extra types.

**Security**

- Tests must not use production credentials, data or traffic. Use fixtures and sandbox accounts.
- Do not commit real `.env` values into `setupFiles` or snapshots.
- Snapshot files can capture secrets or personal data; review them before committing.
- Browser Mode launches a real browser and, if pointed at a real URL, could touch real services. Keep it on a fixture server.

**Operations**

- Keep unit and e2e commands separate. A single `test` script that starts browsers, servers and unit tests is slow and flaky.
- Pin the Vitest, Vite and coverage package versions together; they are coupled.
- Coverage is a signal, not a goal. A high number with weak assertions is misleading.
- Use `--last-failed` (Vitest 5.1+) locally, not as a CI gate that can skip untouched failures.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Config shadowed | Vite plugins/aliases missing in tests | Merge configs explicitly or move `test` into the Vite config |
| Wrong environment | `window is not defined`, or DOM present in server tests | Per-file environment comment; lightest correct environment |
| CSS/asset import error | `unknown extension .css` in a dependency | Inline the import chain via `server.deps.inline` |
| Globals + types | `describe` unknown to TS | Add `vitest/globals` to `types`, or import explicitly |
| Mock not applied | Real module ran | Check hoisting, factory, and `vi.hoisted` for shared values |
| Mock leak | Later test sees earlier spy | Configure `restoreMocks` or restore manually |
| Fake timer leak | Async code hangs | Restore timers in `afterEach`; advance timers deliberately |
| Coverage misleading | High percent, low value | Scope `include` to real source; add assertions; review uncovered branches |
| Coverage misses files | Only imported files reported | Set `coverage.include` to source globs |
| Browser test hangs | Cannot connect to server | Check provider, instances and the fixture URL; Vitest 5.1 fails fast on connection errors |
| Mixed suites | Slow, flaky `test` | Split unit and e2e commands; use `test.projects` |

Diagnose in order: which config file, environment, global policy, mock state, then coverage.

## Verification and completion criteria

Run real commands and distinguish passed, failed and not run.

```bash
pnpm exec vitest run                 # one-shot unit run
pnpm exec vitest                     # watch mode
pnpm exec vitest run --coverage      # coverage run
pnpm exec tsc --noEmit               # test and config typing
```

Add the task-specific check: a test that fails without the fix and passes with it, a per-file environment assertion, a mock-cleanup test that runs twice in one file, or a coverage delta for the changed module.

Complete when:

1. Vitest, Vite, coverage and Node versions are recorded.
2. The config source and the command CI uses are identified.
3. The environment is justified per suite or file.
4. The globals policy and mock cleanup are explicit.
5. Coverage (if used) has a provider, scope and threshold.
6. Unit and e2e suites are separated.
7. The narrow and full commands ran, with results reported.
8. Unverified assumptions and residual risk are listed.

## Related first-party skills

Load only what the task needs.

- `vite` — family entry for broad or mixed Vite work.
- `vite-configuration` — the Vite config Vitest reads, aliases, env and server.
- `vite-builds` — what ships to production; not what tests run.
- `testing` — test strategy, pyramid, fixtures and gates.
- `testing-unit`, `testing-integration` — what belongs at each level.
- `testing-end-to-end`, `playwright` and children (planned) — real browser flows.
- `frontend-testing` — UI-level testing method beyond the Vitest harness.
- `vitest` and children (planned) — broader Vitest guidance if available in the installed set.

## External recommendations

None. `catalog/external-skills.yaml` has no Vite- or Vitest-specific external skill. The `anthropic-tests` and `agent-browser` entries apply to general web testing, not to Vitest configuration, so they are not recommended here. First-party fallback: this skill, its references and vitest.dev.

## Sources

- Vitest 5.1 (5.1.2 shown on vitest.dev), *Configuring Vitest*: config precedence, `defineConfig`, `mergeConfig`, `configDefaults`. https://vitest.dev/config/ (opened 2026-12-08).
- Vitest 5.1, *Test Environment*: `node`/`jsdom`/`happy-dom`/`edge-runtime`, per-file comments, Browser Mode is not an environment. https://vitest.dev/guide/environment (opened 2026-12-08).
- Vitest 5.1, *Coverage*: `v8` default, `istanbul`, provider packages, include/exclude. https://vitest.dev/guide/coverage (opened 2026-12-08).
- Vitest 5.1, *Vitest 5.0 announcement*: requires Vite ≥6.4.0 and Node ≥22.12.0; inline projects inherit root config. https://vitest.dev/blog/vitest-5 (opened 2026-12-08).
- Exact versions and caveats: [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Vitest config](references/vitest-config.md) | Choosing config source, projects, include/exclude, globals or TypeScript types. |
| [Environments and browser](references/environments-and-browser.md) | Selecting an environment or setting up Browser Mode. |
| [Mocking and coverage](references/mocking-and-coverage.md) | Module mocks, spies, timers, cleanup, coverage provider or thresholds. |
| [Failure modes](references/failure-modes.md) | Tests import wrongly, mock incorrectly, or coverage lies. |
| [Sources](references/sources.md) | Checking which Vitest version supports a claim. |
