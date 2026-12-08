# Failure modes

Diagnose by symptom, then confirm with one narrow run. Do not change several variables at once.

| Symptom | Likely cause | First probe | Recovery |
|---|---|---|---|
| Works in IDE, fails in CI | Different config, Node, pool or working directory | Print the loaded config and versions in both places | One authoritative config; align the CI command |
| Import resolves in app, not in test | Alias only in Vite, or a different config file | Compare `resolve.alias`/`test.alias` and the loaded file | Align aliases; remove duplicates |
| `Unexpected token 'export'` from a dependency | ESM dependency externalized | Identify the package from the stack | Inline that package and its chain |
| Passes alone, fails in the suite | Shared module state or leaked mocks | Run with one file, then `--no-isolate` as a diagnostic | Keep isolation; remove module state; reset mocks |
| Fails only with many workers | Memory, native module or shared external resource | Lower `maxWorkers`; try `forks` | Reduce workers or isolate the resource |
| Segfault or binding error | Native addon in a worker thread | Try the `forks` pool | Use `forks`; document why |
| `window` is undefined | `node` environment for DOM code | Check environment per file/project | Set the environment deliberately |
| Layout assertion passes wrongly | jsdom/happy-dom do not implement layout | Check the API used | Move to browser mode or accept the limit explicitly |
| `act` warning | State update outside `act`, or unawaited interaction | Await `user-event`; use `findBy*` | See `vitest-tests`; do not suppress |
| Test hangs under fake timers | Pending promise never flushed | Count timers; try the async timer API | `advanceTimersByTimeAsync` or `runAllTimersAsync` |
| Snapshot rewritten mysteriously | `-u` or watch-mode update | Check the diff and the command | Review every snapshot change; never update blind |
| Coverage differs local vs CI | Different include/exclude, provider or file set | Compare the resolved coverage config | Fix the policy, not the threshold |
| Coverage misses a branch | V8 remapping limits or untranspiled code | Inspect the report, try Istanbul if justified | Document the limitation; add behavioural tests |
| `--changed`/`--shard` skipped a dependent package | Incomplete dependency graph | Compare the selected files with the expected set | Do not use as the only gate |
| Env values wrong | `import.meta.env` vs `process.env` vs mode files | Print both | Set values explicitly per environment |

## Misdiagnosis patterns

- **"It's a Vitest bug."** Usually a Vite resolution difference, a duplicate config or a stale cache. Reproduce with a clean install and an explicit config before blaming the runner.
- **"Disable isolation."** `--no-isolate` is a diagnostic. If the suite only passes without isolation, you have found shared state, not a fix.
- **"Lower the threshold."** A coverage drop is information. Investigate the missing file or branch.
- **"Add retries."** Retries hide nondeterminism. Capture the first failure and fix the cause.
- **"It's just jsdom."** Sometimes true, but confirm which API is missing rather than assuming.

## Blocked work

Report a blocker, with the evidence, when:

- the required Node, Vite plugin, browser or native dependency is unavailable;
- the failure cannot be reproduced in the available environment;
- fixing it would require changing a shared resource you do not own.

Do not claim a run passed when it was filtered, skipped, retried to green or run in watch mode without a complete result.
