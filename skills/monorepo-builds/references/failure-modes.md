# Build failure modes and recovery

## When to load this reference

Load this when a build or test is skipped, when a cache hit is suspect, when affected selection is wrong, when the graph deadlocks, or when a runner upgrade changes behavior. Use it to diagnose in a fixed order before changing configuration.

## Diagnosis order

1. **Runner and version.** Which binary ran, from which config, with which plugins?
2. **Resolved task definition.** What does the runner think the task is, after package-level overrides and defaults?
3. **Graph.** Which edges exist, which are missing, and is there a cycle?
4. **Inputs and outputs.** What is declared, what is actually read and written?
5. **Hash.** Which environment, lockfile, toolchain and flags participate?
6. **Selection.** What base and head, which changed files, which tasks were selected?
7. **Cache.** Local or remote, read or write, which namespace and credentials?
8. **Execution.** Did the command run, or was the result restored?

Changing two layers at once makes the evidence unusable. Fix one, rerun, record.

## Symptom table

| Symptom | Likely cause | Safe recovery | Prevention |
|---|---|---|---|
| Everything rebuilds on every run | Over-broad global inputs, missing cache, unstable hashes | Narrow `globalDependencies`, verify cache is enabled and writable, compare task hashes | Track hit rate and hash inputs |
| Nothing rebuilds after a real change | Missing input, stale cache, unhashed env | Add the input, invalidate the namespace, force a cold run | Input checklist and synthetic change test |
| Shared-package change skipped in consumers | Selection is path-based, not graph-based | Fix reverse-dependency selection and consumer inputs | Shared-change test in CI |
| Test passes without running | Test task cached and restored | Require execution evidence for the gate or disable caching for it | Separate "test ran" from "task succeeded" |
| Missing files after a hit | Undeclared or excluded outputs | Declare outputs, remove over-broad exclusions, compare trees | Cold/warm output comparison |
| Build works locally, fails in CI | Different runner, manager, plugin or linker version | Pin versions and use the same install command | Version record in CI evidence |
| Graph deadlocks | Persistent task used as a normal dependency | Mark persistent/continuous and add readiness | Persistent-task review |
| Cycles rejected | Mutual package or task dependency | Break the cycle at the boundary | Graph check before merge |
| Affected set empty | Bad base, shallow clone, no changes detected | Use merge base, fetch history, verify refs | Record base and head |
| Affected set huge | Lockfile/root config change or coarse inputs | Accept if true; otherwise scope dependency updates and inputs | Understand global invalidation |
| Remote cache auth failure | Token scope, endpoint or namespace mismatch | Fix credentials without disabling cache verification | Separate read/write tokens |
| Cache entry from another branch appears | Shared writable namespace | Stop, isolate, rotate and audit | Trust-boundary design |

## False-green patterns

A false green is more dangerous than a red build because it removes the signal that something is wrong.

| Pattern | Why it passes | What to check |
|---|---|---|
| Health of the task only | Cache restored a previous success | Execution log, cache hit flag, test report timestamp |
| Empty test selection | No files matched the filter | Selected task list and changed-file list |
| Skipped dependency | `--if-present` or a missing script | Task existence per package |
| Test runner exits zero with no tests | Misconfigured glob or project | Test count and report artifact |
| Build reused stale output | Missing input or output declaration | Hash diff and cold-run comparison |
| Required check removed | Pipeline edited to make the branch green | Required-check configuration and review history |

For release gates, require a report that records what ran, not only the exit code.

## Cache poisoning recovery

1. Stop jobs that read the suspect namespace.
2. Preserve the cache key, entry metadata and the job logs.
3. Determine whether untrusted code could write to that namespace.
4. Invalidate the namespace or rotate write credentials; deleting a single entry is insufficient if the write path remains.
5. Rebuild the trusted ref from a clean checkout.
6. Audit artifacts promoted from affected cache entries.
7. Re-enable with read-only access for untrusted runs and a separate trusted write scope.

Do not describe a poisoned cache as a performance incident. It is a supply-chain integrity incident until proven otherwise.

## Runner upgrade checklist

| Area | Check |
|---|---|
| Config schema | Old key names still accepted? Is a migration required? |
| Hashing | Do task hashes change? Are old entries still valid? |
| Selection | Package-level versus task-level default changed? |
| Defaults | Environment mode, concurrency, cacheability, output handling |
| Plugins | Inferred tasks, inputs and outputs changed? |
| Remote cache | Protocol, signature or auth changed? |
| CI | Cached runner image and lockfile agree? |

Treat a semantic upgrade as a cache-boundary change: force a cold run, compare a representative build, then re-enable normal caching. Record the before and after hashes.

## Configuration-change mistakes

- Adding an output without checking the restored tree.
- Adding an input that is generated after the task starts, creating a hash that can never match.
- Removing `cache: false` from a task with external side effects.
- Changing a task command without changing its key inputs; most runners include the command, but verify.
- Assuming a plugin's inferred inputs are complete after upgrading the plugin.
- Using a global pass-through list for values that actually change the output.

## Reporting

State:

- runner, manager and plugin versions;
- the command, base and head, and selected tasks;
- each task's hash and cache result;
- the output tree comparison or the reason it was not possible;
- the trust model for remote cache;
- what remains unverified and who must close it.

Never claim a build passed, a cache hit was correct or an affected set was complete without the corresponding evidence.

## Sources

- Turborepo, *Caching* (accessed 2026-12-08): https://turborepo.com/docs/crafting-your-repository/caching — determinism, hashes, outputs, dry runs and summaries.
- Turborepo, *Configuring turbo.json* (accessed 2026-12-08): https://turborepo.com/docs/reference/configuration — env modes, pass-through values, cache limits and remote cache options.
- Nx, *Run Only Tasks Affected by a PR* (accessed 2026-12-08): https://nx.dev/ci/features/affected — selection, `--explain` and legacy behavior.
- Nx, *Cache Task Results* (accessed 2026-12-08): https://nx.dev/features/cache-task-results — cache contents and side-effect-free requirements.
- Bazel, *Build programs with Bazel* (accessed 2026-12-08): https://bazel.build/run/build — hermeticity, incremental correctness and stable inconsistency.
- SLSA, *Specification v1.2* (accessed 2026-12-08): https://slsa.dev/spec/v1.2/ — provenance and tamper resistance for build artifacts.

Failure behavior is version-specific. Confirm the installed runner before applying a fix that depends on a flag or default.
