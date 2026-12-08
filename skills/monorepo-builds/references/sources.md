# Build sources and version gates

## When to load this reference

Load this when a claim depends on a task-runner, plugin or cache version, when the repository needs a dated source register, or when you must distinguish documented behavior from an assumption carried over from another major.

## Version anchors used at authoring

Checked 2026-12-08. These orient the reader; they are not installed facts.

| Tool | Anchor | Note |
|---|---|---|
| Turborepo | 2.11.14 (2026-12-06) | `tasks` config shape; 1.x used `pipeline` |
| Nx | 24.1.1 stable (2026-12-03) | Task-based affected default; 24.2 was in beta |
| pnpm | 12.28.0 (2026-12-07) | Workspace and recursive-run behavior behind the graph |
| Bazel | No version anchor asserted | Confirm the installed release and whether Bzlmod is enabled |
| GNU Make | 4.4.1 in the authoring environment | Manual semantics; project version may differ |
| Node.js | v26.14.0 LTS at authoring time | Runtime behind JavaScript tasks |

The authoring environment had no Turbo, Nx, pnpm or Bazel binary installed. Do not treat these anchors as evidence that the project under review runs them.

## What each source supports

| Claim area | Primary source | Confidence |
|---|---|---|
| Turborepo config keys, task options, hash inputs | Turborepo *Configuring turbo.json* and *Caching* | Documented, version-gated |
| Turborepo remote cache and env modes | Turborepo configuration reference | Documented, version-gated |
| Nx target config, dependsOn, inputs, outputs | Nx *Project Configuration* | Documented for Nx 24 |
| Nx cache behavior | Nx *Cache Task Results* | Documented for Nx 24 |
| Nx affected selection and legacy mode | Nx *Run Only Tasks Affected by a PR* | Documented for Nx 24 |
| Nx sync behavior | Nx *Sync Generators* | Documented for Nx 24 |
| Bazel package, target and action graph | Bazel *build-ref* and *Build programs* | Stable concepts; version-specific flags |
| Bazel incremental correctness | Bazel *Build programs* | Stable concepts |
| Make prerequisites and phony targets | GNU Make manual | Stable for the installed version |

## Version gates to confirm before advising

1. **Runner major and config key.** Is the root key `tasks` or `pipeline`? Does the installed binary accept it?
2. **Effective task definition.** Which plugin inferred the task, and what inputs and outputs did it infer?
3. **Affected default.** Is selection package-level or task-level? Which future flag changes it?
4. **Base and head.** What refs does the CI provider expose, and does the checkout contain enough history?
5. **Hash inputs.** Are environment, lockfile, toolchain and platform values included automatically, or must they be declared?
6. **Cache scope.** Local, remote, read-only or writable? Which namespace and credentials?
7. **Persistent-task semantics.** `persistent`, `continuous`, `readyWhen`, `interruptible` or none?
8. **Bazel mode.** Bzlmod or legacy workspace? Is remote execution or remote cache in use?
9. **Make model.** Does the repository rely on timestamps, or does a wrapper add content hashing?

If a gate cannot be answered from the repository, mark the advice conditional and name the command that would answer it.

## Citation rules

- Cite the page and retrieval date. Do not cite a version you did not confirm.
- Distinguish documented behavior from observed behavior. The second requires a command and output.
- Do not translate a key, flag or default from one runner to another.
- Do not quote benchmark numbers, cache hit rates or build-time improvements without a measured source.
- Mark preview, beta, release-candidate and future-flag behavior explicitly.
- When a page describes several versions, use the section for the installed major and note the difference.

## Sources

- Turborepo, *Configuring turbo.json* — last updated 2026-12-04, accessed 2026-12-08: https://turborepo.com/docs/reference/configuration
- Turborepo, *Caching* — last updated 2026-12-07, accessed 2026-12-08: https://turborepo.com/docs/crafting-your-repository/caching
- Turborepo, *Running tasks* — accessed 2026-12-08: https://turborepo.com/docs/crafting-your-repository/running-tasks
- Turborepo, *Remote caching* — accessed 2026-12-08: https://turborepo.com/docs/core-concepts/remote-caching
- Nx, *Cache Task Results* — accessed 2026-12-08: https://nx.dev/features/cache-task-results
- Nx, *Run Only Tasks Affected by a PR* — accessed 2026-12-08: https://nx.dev/ci/features/affected
- Nx, *Project Configuration* — accessed 2026-12-08: https://nx.dev/reference/project-configuration
- Nx, *Sync Generators* — accessed 2026-12-08: https://nx.dev/concepts/sync-generators
- Nx, *nx.json reference* — accessed 2026-12-08: https://nx.dev/reference/nx-json
- Bazel, *Repositories, workspaces, packages, and targets* — accessed 2026-12-08: https://bazel.build/concepts/build-ref
- Bazel, *Build programs with Bazel* — accessed 2026-12-08: https://bazel.build/run/build
- Bazel, *Query guide* — accessed 2026-12-08: https://bazel.build/query/guide
- GNU Make 4.4.1 manual — accessed 2026-12-08: https://www.gnu.org/software/make/manual/make.html
- SLSA, *Specification v1.2* — accessed 2026-12-08: https://slsa.dev/spec/v1.2/

Documentation changes without a version bump. Record the access date and re-check before making a claim about a major you have not inspected.
