# Setup failure modes and diagnostics

## Configuration precedence

| Symptom | Likely cause | Check |
|---|---|---|
| Edited option has no effect | A project or `test.use` overrides it | Effective config, per-project `use` |
| Tests from another folder run | Preset `testDir`/`testMatch` | `npx playwright test --list` |
| Wrong environment | `baseURL` from shell or per-project | Log the resolved value |
| Reporter output missing | Array replaces rather than appends | `reporter` config; `--add-reporter` in 1.63+ |
| Snapshot path collisions | Shared `snapshotDir` across projects | `snapshotPathTemplate` |

## Browser and install

| Symptom | Likely cause | Fix |
|---|---|---|
| "Executable doesn't exist" | Browsers not installed for this version | `npx playwright install --with-deps` |
| Works locally, fails in CI | CI image lacks OS dependencies | Install with `--with-deps`; pin image |
| Wrong browser build | Cached binaries from another install | Clear cache or set `PLAYWRIGHT_BROWSERS_PATH` |
| `playwright-core` has no browsers | Core does not download | Use `playwright` or install explicitly |

## Auth state

| Symptom | Likely cause | Fix |
|---|---|---|
| Redirect to login mid-test | Expired state | Refresh in setup; shorten scope |
| Passes locally, fails in CI | Different environment or clock | Per-environment state |
| Random permission errors | Shared account mutated in parallel | Per-worker users |
| Setup passes, consumers fail | Wrong state path or project dependency | Inspect the file and `dependencies` |
| Cross-tenant leakage | One admin state for all roles | State per role and tenant |
| Session cookie missing | Store not captured by `storageState` | Seed it explicitly |

## Server lifecycle

| Symptom | Likely cause | Fix |
|---|---|---|
| Tests hit an old build | `reuseExistingServer` in CI | Disable in CI |
| "Timed out waiting for webServer" | Wrong URL, slow start, port conflict | Health URL, timeout, logs |
| Server left running after failures | Teardown not reached | Manage lifecycle outside or ensure teardown |
| Double server start | Already running locally | `reuseExistingServer` locally only |

## Workers and data

| Symptom | Likely cause | Fix |
|---|---|---|
| Many timeouts at high workers | App/database saturated | Lower workers; measure |
| Passes alone, fails together | Shared data or account | Unique data per worker |
| Memory growth | Too many browsers per machine | Fewer workers; shard |
| Serial tests required | Hidden order dependency | Fix isolation instead |

## TypeScript

| Symptom | Likely cause | Fix |
|---|---|---|
| Fixture types missing | Not extending the base test | Type the extended test |
| Page-object fields undefined | `useDefineForClassFields` semantics | Initialize in constructor or set false |
| Editor errors, runner fine | `tsconfig` include/exclude | Align editor and runner config |

## Stop conditions

Report a blocker when browsers cannot be installed, the server cannot start, credentials are missing or the environment is unreachable. State the exact command, error, what was not run and what is needed. Do not report a project as passing when it was skipped or partially executed.
