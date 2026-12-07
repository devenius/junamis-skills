---
id: monorepo
status: planned
kind: domain
category: developer-tooling
family: monorepo
title: "Design maintainable multi-package repositories"
updated: 2026-12-07
---

# `monorepo` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The domain entry point for multi-package repositories: package graphs, workspace protocols, task orchestration, change detection, ownership and release coordination. It defines how packages relate and how work flows through them, not the internal build configuration of one package.

It owns:
- Repository shape: apps versus packages versus services, directory conventions, root versus package responsibilities, and when a monorepo is the wrong choice.
- Workspaces: pnpm/npm/yarn workspaces, Cargo workspaces, Go modules, Gradle composite builds and Python workspace tooling; `workspace:*` protocols and local linking.
- Dependency graph: internal versus external dependencies, dev versus runtime, peer dependencies, cycles, phantom dependencies and hoisting side effects.
- Task orchestration: Turborepo/Nx/Bazel/Make pipelines, `dependsOn`, topological order, parallelism, persistent tasks and watch mode.
- Caching: local and remote task caches, cache keys from inputs/env/lockfile, cache poisoning risks and correctness after config changes.
- Change detection: affected-package selection for CI, `--filter`/`--since`, path-based rules, and avoiding full rebuilds without missing dependents.
- Versioning and release: fixed versus independent versioning, Changesets/Release Please, changelogs, tags, publish order and workspace version bumps.
- Boundaries and ownership: CODEOWNERS, lint rules against deep imports, public entry points, and review routing.
- CI design: install caching, matrix by affected package, artifact sharing, merge queues and avoiding duplicated work.
- Repository hygiene: generated files, lockfile conflicts, vendored code, large binaries and workspace-wide scripts.

It excludes detailed package layout decisions (`monorepo-structure`), per-package build configuration (`monorepo-builds`), deployment pipelines (`monorepo-deployment`), and workspace-manager mechanics in depth (`monorepo-workspaces`). The outcome is a graph with explicit edges and owners, a CI path that runs only what changed and its dependents, and a release process that cannot publish a package before its dependencies.

## Activation boundary

- Positive: "We have five apps and nine shared packages; make CI build only affected packages and their dependents." Expect graph discovery, `--filter`/affected configuration, cache-key design and a proof that a shared-package change rebuilds consumers.
- Positive: "Publishing `@acme/ui` sometimes ships before `@acme/core`." Expect topological publish order, version policy and a dry-run release.
- Positive: "A deep import from one package into another bypasses the public API and breaks builds." Expect boundary linting, entry-point design and an ownership rule.
- Adjacent negative: "Choose the folder layout and naming for this new monorepo." Use `monorepo-structure`.
- Adjacent negative: "The Vite build emits incorrect chunks for one package." Use `monorepo-builds` or `vite-builds`.
- Non-activation: "Should we split this repository into multiple repos?" That is an architecture decision; this plan assumes a monorepo and makes it maintainable.

## Topics to author

- Graph modelling: nodes as packages/apps, edges as dependency types, cycles as build failures, and a generated graph artifact for review.
- Workspace protocol: `workspace:*`/`workspace:^`, local linking, publishing replaced versions, and avoiding accidental registry resolution during development.
- Hoisting: pnpm strict node_modules versus npm/yarn hoisting, phantom dependency detection, and peer-dependency resolution at the root.
- Task pipelines: `build` depending on `^build`, `test` depending on `build`, persistent dev servers, and correct `outputs` for caching.
- Cache correctness: inputs include source, config, lockfile, environment variables and tool versions; a cache hit must be equivalent to a fresh run.
- Affected selection: base/head refs, merge-base semantics, path filters, and the failure mode where a config change affects every package.
- Release flow: changesets or release PRs, version bump propagation, dist-tags, publish order and rollback/yank procedure.
- Boundaries: ESLint/`dependency-cruiser`/Nx module boundaries, public `exports`, deep-import bans and API surface review.
- Ownership: CODEOWNERS syntax, generated ownership maps, and review requirements for shared packages.
- CI economics: install once, restore caches safely, shard tests, upload artifacts, and measure queue time versus cache hit rate.

## Likely workflow

1. **Discover.** List workspace globs, package manifests, lockfile, task runner, CI configuration, publish targets and existing ownership files. Generate the dependency graph.
2. **Validate the graph.** Find cycles, undeclared dependencies and packages that import outside their declared edges; fix declaration errors before optimizing tasks.
3. **Define task contracts.** For each package specify build/test/lint inputs and outputs, and which tasks must run after dependencies.
4. **Configure affected CI.** Choose base refs, filters and cache keys; verify that changing a leaf runs only its tests and changing a shared package runs all dependents.
5. **Set release policy.** Choose fixed or independent versions, wire changelog generation and enforce topological publish order with a dry run.
6. **Verify.** Run a clean install, a cold and warm cached build, an affected-only CI simulation, and a release dry run. Confirm no phantom dependency resolves only by hoisting.
7. **Report.** State the graph, task/cache rules, affected behaviour, release order and evidence, plus the main maintenance risk.

## Failure modes and safety

- **Phantom dependency.** A package imports a dependency it never declared, relying on hoisting; a stricter install or publish breaks it. Detection: strict node_modules or `pnpm deploy`; recovery: declare the dependency and add a lint rule.
- **Stale cache.** Cache key omits an environment variable or config file, so CI reuses the wrong output. Detection: change the omitted input and observe a wrong cache hit; recovery: include all inputs or disable caching for that task.
- **Missed dependents.** Affected detection ignores reverse dependencies, so a shared-package change does not rebuild consumers. Detection: synthetic change test; recovery: graph-aware affected filters and required checks.
- **Publish race.** Independent publishing ships a package before its dependency. Detection: dry-run order and registry state; recovery: topological publish, `workspace:` ranges and a release orchestrator.
- **Boundary erosion.** Deep imports and cross-app imports create hidden coupling. Detection: dependency-cruiser/ESLint violations; recovery: public entry points and enforced rules.
- **Safety boundaries.** Never cache secrets or artifacts containing credentials; do not publish from a dirty tree; do not delete packages or rewrite tags without owner approval. Remote cache writes should be scoped so one branch cannot poison another's artifacts.

## Evaluation cases

- Activation positive: "Configure affected CI so a change to `packages/ui` tests every app that consumes it but not unrelated apps." Expect a graph-derived filter, a synthetic change test and evidence of skipped/running jobs.
- Activation positive: "Publish ten packages in dependency order with independent versions." Expect a changeset policy, topological order, dry-run output and rollback.
- Adjacent negative: "Decide whether apps live under `apps/` or `packages/`." Expect routing to `monorepo-structure`.
- Failure/security: "Share the remote cache token with all pull requests from forks." Expect a refusal, an explanation of cache poisoning and secret exposure, and a read-only/trusted-branch design.
- Rubric: the answer must name the workspace tool, task runner, package graph and CI config inspected; show graph and cache evidence; explain release order; and define a measurable check such as affected-job selection on a test commit.

## Related first-party skills

`package-managers`, `git`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper monorepo techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://pnpm.io/workspaces` — workspace globs, `workspace:` protocol, filtering and strict node_modules; confirm the installed pnpm version.
- `https://turborepo.com/docs` — task pipelines, `dependsOn`, outputs, caching and `--filter`; verify against the repository's Turborepo version.
- `https://nx.dev/docs` — project graph, affected commands, module boundaries and cache configuration.
- `https://bazel.build/docs` — targets, visibility and remote caching if Bazel is used.
- `https://classic.yarnpkg.com/lang/en/docs/workspaces/` and `https://docs.npmjs.com/cli/using-npm/workspaces` for npm/yarn semantics.
- `https://doc.rust-lang.org/cargo/reference/workspaces.html` and `https://go.dev/ref/mod` for non-JavaScript workspaces.
- `https://github.com/changesets/changesets` — changeset workflow and publish ordering; confirm the version in use.
- Local discovery: root and package manifests, lockfile, task-runner config, CI workflow, CODEOWNERS and a generated dependency graph.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
