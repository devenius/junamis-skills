# Family failure modes and diagnostics

Use this table when a Playwright run fails and the cause is not yet localized. Each row names the likely layer and the child that owns the fix.

## Configuration and version

| Symptom | Likely cause | Check | Owner |
|---|---|---|---|
| `Cannot find module '@playwright/test'` | Runner not installed, or library-only project | Manifest, lockfile | `playwright-setup` |
| Option or API not recognized | Advice from a newer major or another binding | `npx playwright --version`, binding docs | `playwright` / `playwright-setup` |
| "Executable doesn't exist" | Browser not installed for this version | Install output, `PLAYWRIGHT_BROWSERS_PATH` | `playwright-setup` |
| Tests hit the wrong URL | `baseURL`/env mismatch, per-project override | Config layering, env vars | `playwright-setup` |
| Stale app under test | `reuseExistingServer` in CI | Config, pipeline | `playwright-setup` |
| Config value ignored | A preset or project override wins | Effective config | `playwright-setup` |

## Auth and isolation

| Symptom | Likely cause | Check | Owner |
|---|---|---|---|
| Redirect to login mid-test | Expired or wrong `storageState` | State age, environment, role | `playwright-setup` |
| Passes alone, fails in parallel | Shared account, tenant or data | Worker count, fixtures | `playwright-setup` |
| Permission errors under load | One account mutated by many workers | Account model | `playwright-setup` |
| Cross-tenant data visible | Shared admin state | Per-role state | `playwright-setup` / `security` |

## Locator, wait and network

| Symptom | Likely cause | Check | Owner |
|---|---|---|---|
| Strict-mode violation | Broad locator matches several elements | Locator tree in trace | `playwright-flows` |
| Click times out on a visible element | Overlay, animation, `inert`, disabled | Actionability snapshot | `playwright-flows` |
| Passes locally, fails on CI | Missing wait or slower environment | Trace | `playwright-flows` / `playwright-operations` |
| Assertion passed too early | Non-retrying `expect` on a read value | Assertion form | `playwright-flows` |
| Wrong response awaited | Ambiguous URL predicate | Network log | `playwright-flows` |
| Stub hides a real failure | Dependency under test was mocked | Route list | `playwright-flows` |
| Route leaks between tests | Shared context | Context scope | `playwright-setup` |

## Operations and artifacts

| Symptom | Likely cause | Check | Owner |
|---|---|---|---|
| No trace on failure | `trace: 'off'` | Config, CI | `playwright-operations` |
| Partial reports after sharding | Missing blob/merge step | Reporter config | `playwright-operations` |
| Disk or quota exhaustion | Always-on video/trace | Retention, modes | `playwright-operations` |
| Timeouts everywhere | Workers above capacity | Worker count, app logs | `playwright-operations` |
| Secrets in artifacts | Real session captured | Artifact inspection | `playwright-operations` / `security-secrets` |
| Quarantined tests rot | No owner or expiry | Quarantine list | `playwright-operations` |

## Stop conditions

Report a blocker instead of guessing when:

- browsers cannot be installed and the environment cannot run the tests;
- the application cannot be started or reached;
- credentials or test accounts are unavailable;
- a destructive flow would run against shared staging or production without approval;
- the only available evidence is a green run you cannot reproduce.

State what was attempted, the exact command, the error, what was not run, and what is needed.
