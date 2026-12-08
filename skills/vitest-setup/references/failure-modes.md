# Failure modes

## Resolution

| Symptom | Check | Fix |
|---|---|---|
| Alias works in the IDE, fails in CI | Which config CI loads; `resolve.alias` vs `test.alias` vs tsconfig | One runtime source; remove duplicate config |
| Import works in app, fails in test | Conditions, `exports`, plugin `apply` | Align conditions or add a narrow alias |
| `Unexpected token 'export'` from a dependency | The package is externalized ESM | Inline that package and its import chain |
| CSS/asset import fails in a dependency | Whole import chain not inlined | Inline every package in the chain |
| Two copies of a module with different state | Duplicate resolution paths | Deduplicate the alias/link; check workspace layout |

## Environment

| Symptom | Check | Fix |
|---|---|---|
| `window is not defined` | Environment for that file/project | Move to jsdom/happy-dom or split the project |
| Layout assertion passes wrongly | jsdom/happy-dom do not lay out | Browser mode or remove the assertion |
| Missing `matchMedia`/`ResizeObserver` | Polyfill absent | Add an explicit stub in setup, not a silent global |
| Browser-only API fails | Environment is not a browser | Real browser mode or Playwright |

## Execution

| Symptom | Check | Fix |
|---|---|---|
| Passes alone, fails together | Shared module state, leaked mocks | Keep isolation; reset state; shuffle files to confirm |
| OOM with several workers | Memory per worker, coverage, large fixtures | Lower `maxWorkers`; split projects; collect coverage separately |
| Segfault or binding error | Native addon in threads | Use `forks` |
| Hangs | Fake timers, open handles, unresolved promise | Find the handle; see `vitest-tests` for timers |
| Timeout only in CI | Slower machine, more files, cold cache | Measure; raise only with evidence |
| Flaky green | Retries masking races | Remove retry, reproduce, fix |

## Coverage

| Symptom | Check | Fix |
|---|---|---|
| Numbers differ local vs CI | Include/exclude, provider, file set, version | Same config and versions; explain the difference |
| 100% but a bug escaped | Coverage measures execution, not assertions | Add behavioural and failure-path cases |
| Branch missing though it ran | V8 remapping limit or transpiled code | Inspect the report; consider Istanbul; document |
| Threshold fails on generated files | Include pattern too broad | Exclude generated code explicitly |
| Threshold lowered recently | Git history / config diff | Restore; add tests or record an accepted risk |

## Recovery discipline

1. Reproduce with one command and one file.
2. Change one variable at a time (config, pool, worker count, environment).
3. Revert experiments that do not explain the failure.
4. Record the final config and the command output.
5. If the environment cannot reproduce it, report the blocker instead of claiming success.
