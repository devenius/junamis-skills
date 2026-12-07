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

## Distinctive scope

Design maintainable multi-package repositories. This domain is part of the `monorepo` family in the `developer-tooling` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `monorepo-structure`, `monorepo-workspaces`, `monorepo-builds`, `monorepo-deployment`. The family must not require all of them.

Technology anchors to verify against the installed version: package boundaries; pnpm/npm/yarn workspaces; Turborepo/Nx task graph; affected builds/cache; versioning/publishing; independent deployment; shared types.

## Activation boundary

- Positive: in a monorepo project, this task must produce “Design maintainable multi-package repositories”; inspect package boundaries and pnpm/npm/yarn workspaces first.
- Positive: an existing monorepo project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad monorepo redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `package-managers` or `git` rather than this one.

## Topics to author

- app/package boundaries, shared types and dependency direction
- pnpm, npm or Yarn workspaces and version policies
- Turborepo or Nx task graphs, caching and affected builds
- independent artifacts, environment isolation and integration tests
- package boundaries
- pnpm/npm/yarn workspaces
- Turborepo/Nx task graph
- affected builds/cache
- versioning/publishing
- independent deployment
- shared types
- workspaces/versioning
- task graphs/caching
- affected builds

## Likely workflow

1. **Discover.** Inspect package boundaries and pnpm/npm/yarn workspaces; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Turborepo/Nx task graph and affected builds/cache to capture what exists before changing it.
3. **Bound.** Confirm the task is `monorepo`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Design maintainable multi-package repositories”; preserve versioning/publishing and keep unrelated refactoring out.
5. **Verify.** Use independent deployment plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured package boundaries; unverified pnpm/npm/yarn workspaces; missing rollback for Turborepo/Nx task graph; unsafe production or shared-environment change affecting affected builds/cache.
- Verify versioning/publishing before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our monorepo project, we need to Design maintainable multi-package repositories; here are the current package boundaries and pnpm/npm/yarn workspaces.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `package-managers` or `git`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version monorepo project with Turborepo/Nx task graph; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break affected builds/cache, leak versioning/publishing, or affect production independent deployment; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual monorepo anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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

- https://pnpm.io/workspaces (verify current version at authoring time)
- https://turborepo.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
