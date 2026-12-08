---
name: monorepo-builds
description: "Design and review monorepo task graphs and caching: Turborepo, Nx, Bazel and Make dependencies, topological order, inputs and outputs, cache keys, local and remote cache, affected selection, parallelism, persistent and watch tasks, and correctness after configuration changes. Use when a shared-package change skips consumers, a cache hit serves stale output, or CI rebuilds everything. Does not own workspace protocols, release versioning or deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: monorepo
  category: developer-tooling
  kind: capability
---

# Monorepo builds, task graphs and caching

## Purpose and activation

Outcome: an explicit task graph, a task contract for every cacheable task, a cache key that changes whenever the result could change, affected selection that includes every dependent, and a verification path that distinguishes a real pass from a cache replay.

Activate this skill when:

- A change to a shared package does not rebuild or retest its consumers.
- CI rebuilds the whole repository, or `--affected` selects everything after a lockfile edit.
- A cached artifact is stale, missing files, or green without the tests having run.
- You must define `dependsOn`, topological order, `inputs`, `outputs`, environment participation or cacheability.
- A remote cache is shared across branches, forks or trust boundaries, or a cache-poisoning risk needs review.
- Persistent dev servers or watch tasks block the graph, restart incorrectly or deadlock dependents.
- A task runner, plugin, config schema or lockfile changed and existing cache entries may no longer be valid.
- You must compare Turborepo, Nx, Bazel or Make behavior for the same repository.

The deliverable is a task contract and a change-selection plan. The user edits configuration, runs builds and configures cache credentials after review.

## When not to use

- **Workspace declarations, `workspace:` protocols, catalogs, lockfile ownership or publish order.** Use `monorepo-workspaces`.
- **Package boundaries, dependency direction, public entry points or shared types.** Use `monorepo-structure`.
- **Deployable artifacts, environment isolation, contract tests or rollback.** Use `monorepo-deployment`.
- **CI stage design, artifact promotion, approval gates or provenance policy.** Use `devops-ci-cd` and `security-supply-chain`; this skill supplies the task graph those stages run.
- **Compiler or bundler configuration inside one package, or build performance profiling of one tool.** Use `typescript-configuration`, the detected bundler skill or `performance`.
- **A single-package build with no task graph.** Use the package's build tool documentation; this skill adds nothing.
- **Running `turbo`, `nx`, `bazel`, `make` or a remote-cache mutation.** The user executes those commands.

## Project discovery

Establish the runner and its effective behavior before proposing edits.

| Area | What to find |
|---|---|
| Runner and version | Turborepo, Nx, Bazel, Make, a package-manager recursive run or a mix; exact version from the lockfile and CI. |
| Package manager | Manager and major, workspace globs and lockfile. The runner reads the graph from these; a mismatch changes selection and hashing. |
| Task configuration | Root config, package-level overrides, inferred tasks, plugin versions and the resolved task definitions the runner actually uses. |
| Graph inputs | Internal dependency edges, `dependsOn` forms, implicit dependencies, generated or checked-in code, and known cycles. |
| Inputs and outputs | Declared file globs, environment variables, lockfile participation, outputs that escape the package or the repository, and tasks that write outside declared outputs. |
| Cache | Local cache location, remote cache provider and endpoint, read/write credentials, signature settings, retention, and who can write. |
| Affected selection | Base and head refs, merge-base behavior, path filters, task-level versus package-level selection, and the CI provider's checkout depth. |
| Persistent tasks | Dev servers, watchers and other non-exiting tasks; readiness signals; whether anything depends on them. |
| Failure evidence | The task hash, cache hit or miss, selected projects, changed files and the exact command that produced the result. |
| Acceptance | The synthetic change, cold and warm runs, and affected-selection evidence a reviewer will accept. |

Record the runner version before quoting a key name or flag. Turborepo 1.x used a `pipeline` key; current 2.x documentation uses `tasks`. Nx 24 defaults to task-based affected while Nx 23 and earlier were project-based. Bazel and Make have no equivalent affected command.

## Workflow

1. **Pin the toolchain.** Record runner, package manager, plugin and Node or language runtime versions. A runner upgrade, plugin upgrade or lockfile change can invalidate every cache entry; treat it as a cache-boundary change, not a routine edit.
2. **Draw the task graph.** Nodes are `package#task`; edges are dependency edges (`^task`), same-package edges (`task`) and explicit cross-package edges. Include generated-code tasks and any task that must run before another. Find cycles and missing edges before tuning concurrency.
3. **Write the task contract.** For each task record command, inputs, outputs, environment, cacheability, persistence, timeout, resource constraints and owner. A task with no declared outputs caches only logs; a task that mutates external state must not be cached.
4. **Make outputs real.** Declare every file the next task or the deployable consumes. Outputs must stay inside the repository; undeclared outputs disappear on a cache hit and produce a false green. Exclude caches and temporary directories that should not be restored.
5. **Design the hash.** The cache key must include source inputs, task definition, lockfile changes that affect the package, relevant environment values and toolchain identity where the runner supports it. A value passed through to the process but excluded from the hash is a stale-cache bug waiting to happen.
6. **Treat remote cache as a trust boundary.** Separate read and write authority. Untrusted pull requests should read only a cache they are allowed to trust, or use an isolated namespace; a shared writable cache lets one branch supply another branch's output. Verify signatures where the provider supports them, understanding that signing checks integrity, not safety.
7. **Configure affected selection.** Choose the base commit deliberately: the merge base with the target branch, or the last successful commit, not simply `main` on every run. Ensure the checkout has enough history for the comparison. Verify that reverse dependencies and config or lockfile changes select the right tasks.
8. **Handle parallelism and shared resources.** Independent tasks may run concurrently; tests that bind a fixed port, write a shared directory or exhaust memory need a resource rule or serialization. Do not raise concurrency until the graph and resource constraints are correct.
9. **Model persistent tasks.** Mark watch servers persistent and give dependents a readiness signal or an explicit wait. A persistent task must not be a normal dependency that never completes. Ensure watch mode re-runs the right tasks after an input change.
10. **Revalidate after configuration change.** When inputs, outputs, env, runner version or plugins change, force a cold run and compare with a warm run. Do not trust old cache entries after a semantic config change.
11. **Report.** State the graph, task contracts, hash inputs, affected rules, remote-cache trust model, synthetic checks and every command left to the user. Never claim a build, cache hit or affected run executed.

### Runner comparison

| Runner | Graph expression | Affected mechanism | Watch out for |
|---|---|---|---|
| Turborepo 2.x | `turbo.json` `tasks`, `dependsOn`, `inputs`, `outputs`, `cache`, `persistent` | `--affected`, `--filter`, SCM base and head; package-level by default, task-level behind a future flag | A missing output means a silent partial restore; `passThroughEnv` does not affect the hash. |
| Nx 24.x | `nx.json` `targetDefaults`, `namedInputs`, per-project targets and `dependsOn` | `nx affected -t`, `--base`, `--head`, `--explain`; task-based by default in 24 | `dependsOn` alone does not make a task affected; inputs and outputs do. |
| Bazel | Packages and rules in `BUILD` files; action graph from declared inputs | No built-in affected command; target patterns plus `query`/`rdeps` or CI change mapping | Hermetic actions require complete declared inputs; undeclared reads break correctness. |
| Make | File targets and prerequisites; phony targets | None; path filters or wrapper scripts decide what to invoke | Timestamps and commands are not a complete correctness model; interrupted writes can leave stale outputs. |
| Package-manager recursive run | `pnpm -r`, `npm --workspaces`, Yarn workspace commands | Filter by package, not by change | No task hash or cache; ordering depends on the manager and declared graph. |

Use the runner the repository already has. Do not introduce a second orchestrator to solve a selection bug.

### Cache-key checklist

- Source files that the task reads, including generated files and root configuration.
- The resolved task definition, including command, arguments, env list and outputs.
- Lockfile or dependency resolution affecting the package.
- Environment values that change the output, not only values that are convenient to pass.
- Runner, plugin and toolchain versions where they affect output.
- The operating system or architecture when the artifact is platform-specific.
- Any cache-affecting CLI flag or arbitrary argument the runner includes.

If an input cannot be enumerated, disable caching for that task or make the task deterministic first. A broad `globalDependencies` entry that includes a frequently edited file causes cache misses, not incorrectness; a missing entry causes the dangerous false hit.

## Correctness, security, performance and operations

**Correctness**

- A cache hit is a claim that the inputs are equivalent. Verify with a forced cold run after changing inputs, outputs, env or config.
- Affected selection is a claim that no omitted task could fail. Test it with a synthetic change to a leaf, a shared package and a root config file.
- Restoring outputs without running tests can make a pipeline green while the test never executed in that run. Keep a required test result that records execution, not only cache restoration.
- Ordering is not selection. A dependency edge orders tasks; it does not by itself carry a source change to a dependent's task. Declare inputs or output dependencies that reflect the real data flow.
- A task that reads an undeclared file or writes an undeclared output is non-hermetic. Fix the declaration or accept that caching is unsound.

**Security**

- Do not let untrusted code write to a cache that privileged jobs read. Separate namespaces, use read-only tokens for pull requests, and rebuild from a trusted commit when provenance is unclear.
- A cache entry is executable content. Treat a cache hit as you would an artifact download: verify the source and scope before trusting it in a release job.
- Do not put secrets in cache keys, logs, artifact names or task arguments. Environment values used in a hash may appear in diagnostics.
- Pin runner, plugins and remote-cache clients. An unpinned plugin can change hashing or selection behavior without a repository diff.
- Remote-cache credentials belong to the CI environment, scoped to the repository and operation. Do not reuse a developer token in an untrusted workflow.

**Performance**

- Optimize the critical path: install, graph construction, longest task chain and artifact upload, measured separately. A high hit rate with a slow restore can still be slower than a fast uncached task.
- Cache tasks whose output is expensive and whose inputs are well understood. Do not cache tasks faster than a cache round trip or tasks with enormous outputs.
- Parallelism is bounded by CPU, memory, ports and external services. Measure before raising concurrency; a faster graph that flakes is not faster.
- Watch mode is a development tool, not a CI optimization. Do not make correctness depend on a watcher having noticed a change.

**Operations**

- Record the runner version, config hash, base and head commits, selected tasks and cache hit or miss for each task.
- Make cache invalidation deliberate. Changing a cache namespace is a safe recovery; deleting a shared cache affects every consumer.
- Keep a cold-run path available for release candidates. A release built entirely from cache has not exercised the build in that environment.
- Define who may change task configuration. A task-contract change is a build-system change and needs review by the owner of the affected packages.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Missed dependent | Shared package changed but consumers did not run | Fix reverse-dependency selection and inputs; add a synthetic shared-change check; rerun the affected set. |
| Stale cache hit | Old output restored after a source or env change | Identify the omitted input, invalidate the affected cache entries, add the input, and force a cold run. |
| False green | Pipeline passes but the test did not execute | Require execution evidence; disable caching for the gate or record a cache-hit-aware result. |
| Partial output restore | Build succeeds but files are missing after a hit | Declare all outputs, check exclusions, and compare a cold and warm output tree. |
| Cache poisoning | Output from an untrusted branch appears in a trusted job | Stop the job, invalidate the namespace, rotate cache credentials, audit recent writes and separate trust scopes. |
| Over-broad invalidation | Every task misses after an unrelated edit | Narrow `globalDependencies` or the global env list; measure the hit rate before and after. |
| Cycle or deadlock | Tasks wait forever or the runner rejects the graph | Break the cycle at the package boundary or remove the false edge; do not hide it with a concurrency setting. |
| Persistent task deadlock | Dependents never start because a dev server never exits | Mark it persistent and use a readiness signal or an explicit separate command. |
| Wrong base commit | Affected set is empty or selects unrelated work | Use the merge base or last successful commit; fetch enough history; record base and head in evidence. |
| Config change without invalidation | Old cache reused after a semantic input or output edit | Force a cold run and bump the cache namespace; treat the config diff as a cache-boundary change. |
| Unverified claim | "Cached build is correct" without a cold comparison | Mark unverified and name the cold-run check and owner. |

Diagnose in order: runner and version, resolved config, graph edges, task inputs and outputs, env participation, base and head, cache namespace and credentials. Do not clear a shared cache as a first step.

## Verification and completion criteria

Use read-only planning commands first, then the project's real build commands. The user runs them; listing a command does not mean it was executed.

- Graph inspection: the runner's dry-run, graph or explain output, for example `turbo run <task> --dry=json`, `nx affected -t <task> --graph` or `nx affected -t <task> --explain`, `bazel query`, or `make -n`.
- Cold and warm comparison: record the task hash, output tree, logs and duration for both.
- Synthetic changes: edit a leaf, a shared package and a root config file in a scratch branch; record which tasks are selected.
- Cache boundary: change one declared input and one undeclared input; confirm the first misses and the second is either declared or documented as unsound.
- Remote cache: confirm read/write scope and namespace for trusted and untrusted jobs, or state that remote cache is not in use.

Complete when:

1. The runner, package manager and plugin versions are recorded.
2. Every task has a command, inputs, outputs, env policy, cacheability and owner.
3. The graph has no unexplained cycle or missing edge, and ordering matches the real data flow.
4. Every cache input that can change the output participates in the hash, or the task is explicitly uncacheable.
5. Affected selection uses a deliberate base and head and includes reverse dependencies and config changes.
6. Remote-cache write authority is separated from untrusted runs, and the recovery path is stated.
7. A cold run and a synthetic-change check are recorded, or listed as unexecuted with an owner.
8. No build, cache hit or affected run is claimed as executed when it was not.

## Related first-party skills

Load only what the task needs. The monorepo capabilities are independently selectable.

- `monorepo` — family entry point for graph, change detection and CI design.
- `monorepo-workspaces` — workspace globs, protocols and lockfile that the task graph reads.
- `monorepo-structure` — package boundaries and dependency direction that determine valid edges.
- `monorepo-deployment` — what happens to the artifacts this graph produces.
- `devops-ci-cd` — stage design, artifact promotion, approval and evidence.
- `devops-deployment` — post-deploy verification, not build verification.
- `typescript-configuration` — `tsc -b`, project references and declaration build behavior inside a task.
- `nodejs-packaging` — package output and consumer contract.
- `testing` and `testing-integration` — suite selection, isolation and what a test result means.
- `performance` — profiling a single build when the bottleneck is inside one task.
- `security-supply-chain` — provenance, signing and dependency trust around cached artifacts.
- `git-workflow` — base refs, merge queue and review of build-configuration changes.

If a named skill is unavailable, apply this skill's method and record the gap; do not invent its procedure.

## External recommendations

None. No external skill, task-runner configuration, remote-cache service or CI template is recommended or bundled. Hashing, selection and plugin behavior are version-specific, and a copied configuration would be an unpinned dependency whose correctness cannot be assumed. The first-party fallback is this skill, its references and the official documentation for the installed runner. If a third-party plugin or cache service is proposed, review it as a dependency with a pin, owner, trust boundary and removal plan.

## Sources

- Turborepo 2.11.14, *Configuring turbo.json* — `tasks`, `dependsOn` forms, `inputs`, `outputs`, `cache`, `persistent`, `globalDependencies`, `globalEnv`, `passThroughEnv`, `envMode`, future flags and `remoteCache`; page last updated 2026-12-04, accessed 2026-12-08: https://turborepo.com/docs/reference/configuration. The anchor is 2.11.14 (2026-12-06); 1.x used a different config shape.
- Turborepo, *Caching* — global and task hashes, lockfile and root dependency participation, outputs, `--dry`, `--summarize`, `--force`, worktree cache sharing and the determinism assumption; last updated 2026-12-07, accessed 2026-12-08: https://turborepo.com/docs/crafting-your-repository/caching.
- Nx 24.1.1, *Cache Task Results* — task hashing, cacheable targets, inputs and outputs, local then remote lookup and side-effect-free requirements; accessed 2026-12-08: https://nx.dev/features/cache-task-results.
- Nx, *Run Only Tasks Affected by a PR* — `nx affected -t`, base and head, input-based selection, `--explain`, `.nxignore`, lockfile behavior and the Nx 23 project-based legacy mode; accessed 2026-12-08: https://nx.dev/ci/features/affected.
- Nx, *Project Configuration* — `targetDefaults`, targets, `dependsOn`, `cache`, `inputs`, `outputs`, `parallelism`, `continuous` and `readyWhen`; accessed 2026-12-08: https://nx.dev/reference/project-configuration.
- Nx, *Sync Generators* — task and global sync, `nx sync`, `nx sync:check` and the warning that selection happens before sync applies changes; accessed 2026-12-08: https://nx.dev/concepts/sync-generators.
- Bazel, *Repositories, workspaces, packages, and targets* and *Build programs with Bazel* — repository and package model, action graph, loading/analysis/execution phases, hermetic sandboxing and correct incremental rebuilds; accessed 2026-12-08: https://bazel.build/concepts/build-ref, https://bazel.build/run/build.
- GNU Make 4.4.1 manual — target/prerequisite semantics, phony targets, parallel execution and timestamp-based incremental behavior; accessed 2026-12-08: https://www.gnu.org/software/make/manual/make.html.

Runner flags, config keys, future flags and cache semantics change across majors. Confirm the installed version before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Task graph](references/task-graph.md) | You are mapping dependencies, topological order, task contracts, persistent tasks or a runner-to-runner comparison. |
| [Cache correctness](references/cache-correctness.md) | You are designing hash inputs, outputs, environment participation, remote-cache trust or cache invalidation. |
| [Affected selection](references/affected-selection.md) | You are choosing base and head commits, filters, task-level selection or a synthetic change test. |
| [Failure modes](references/failure-modes.md) | A stale hit, false green, missed dependent, deadlock or cache-poisoning symptom needs diagnosis. |
| [Sources](references/sources.md) | You need the dated register, version gates or citation rules for runner behavior. |
