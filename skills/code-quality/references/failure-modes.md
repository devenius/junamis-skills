# Failure modes

Each row names the observable symptom before the cause, because the symptom is what a team reports.

## Tool and configuration

| Symptom | Likely cause | Diagnosis | Recovery |
|---|---|---|---|
| A rule "everyone knows" is enforced never fires | The config object does not match the file, a later object overrides it, or the plugin is not registered | Inspect the resolved config for a real file; add a deliberate failing fixture | Fix `files`/`ignores` or ordering; keep the fixture as a regression test |
| Two tools report the same line differently | Formatter and linter both own layout | Compare their rule sets | Move layout to the formatter; disable it in the linter |
| Files change on every run | Two formatters, or a non-deterministic plugin ordering | Run twice and diff | Keep one formatter and one plugin order |
| Local passes, CI fails | Version drift, different Node, different config lookup | Print versions and the resolved config in both | Pin versions; run the identical command |
| Config ignored after a move | ESLint 10 resolves config from the linted file's directory upward | Check where the file sits relative to the config | Place the config at the right root or pass `--config` explicitly |

## Baseline and suppressions

| Symptom | Likely cause | Recovery |
|---|---|---|
| Suppression count only grows | No owner, no burn-down, no budget | Assign owners, set a cap, fail on new suppressions |
| Unused disables hide new violations | Stale comments kept after the code changed | Enable unused-directive reporting and prune |
| Baseline regenerated to "fix" CI | The gate is being bypassed | Review baseline diffs like code; require approval |
| Rule disabled for a whole file | One hard line | Narrow to the line or fix the cause |
| Security rule disabled silently | Delivery pressure | Require a security owner's documented risk acceptance |

## CI

| Symptom | Likely cause | Recovery |
|---|---|---|
| Required check pending forever | Path filter skipped the job | Run the aggregate job unconditionally |
| Cached run misses a new error | File cache is stale for cross-file or type-aware rules | Disable the cache for those rules or key it correctly |
| Lint time explodes | Unbounded rules, type-aware rules everywhere, no changed-files subset | Measure, split fast/slow, cache safely |
| Autofix commits bypass review | Bot pushes to a protected branch | Route fixes through a pull request with tests |
| Green build, broken source | `--fix` changed semantics and tests were not rerun | Always test after autofix |

## Reporting

Never report a tool as passing unless its output was seen. Distinguish:

- **verified** — the command ran and its output is quoted;
- **unverified** — a command is proposed but not run;
- **blocked** — the repository, tool or CI log is unavailable, with the specific gap named.

A configuration that was written but not executed is `unverified`, even when it looks correct.

## Prevention

- One owner per concern, named in the config or a `CODEOWNERS` entry.
- A failing fixture for every rule the team believes is critical.
- The same command and versions locally and in CI.
- A budget and a burn-down target for the baseline.
- A short review checklist for config changes: new rule, reason, scope, owner and rollback.
