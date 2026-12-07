---
id: project-discovery-stack-detection
status: planned
kind: capability
category: foundation
family: project-discovery
title: "manifests, lockfiles, runtime versions, configuration and actual entrypoints"
updated: 2026-12-07
---

# `project-discovery-stack-detection` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

manifests, lockfiles, runtime versions, configuration and actual entrypoints. This capability is part of the `project-discovery` family in the `foundation` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: package.json engines/packageManager; lockfiles (pnpm-lock, package-lock, yarn.lock, uv.lock, poetry.lock, go.sum); .nvmrc/.tool-versions/pyproject/go.mod/Cargo.toml; framework config and actual entrypoints; CI workflows and scripts; monorepo workspace boundaries; environment variable names (never values).

## Activation boundary

- Positive: in a project-discovery project, this task must produce “manifests, lockfiles, runtime versions, configuration and actual entrypoints”; inspect package.json engines/packageManager and lockfiles first.
- Positive: an existing project-discovery project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad project-discovery redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-architecture` or `software-engineering` rather than this one.

## Topics to author

- manifests
- lockfiles
- runtime versions
- configuration
- actual entrypoints
- package.json engines/packageManager
- .nvmrc/.tool-versions
- pyproject.toml
- go.mod
- Cargo.toml
- pom.xml/build.gradle
- Dockerfile
- CI config
- entrypoints

## Likely workflow

1. **Discover.** Inspect package.json engines/packageManager and lockfiles; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use .nvmrc/.tool-versions and pyproject.toml to capture what exists before changing it.
3. **Bound.** Confirm the task is `project-discovery-stack-detection`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “manifests, lockfiles, runtime versions, configuration and actual entrypoints”; preserve go.mod and keep unrelated refactoring out.
5. **Verify.** Use Cargo.toml plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured package.json engines/packageManager; unverified lockfiles; missing rollback for .nvmrc/.tool-versions; unsafe production or shared-environment change affecting pyproject.toml.
- Verify go.mod before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our project-discovery project, we need to manifests, lockfiles, runtime versions, configuration and actual entrypoints; here are the current package.json engines/packageManager and lockfiles.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-architecture` or `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version project-discovery project with .nvmrc/.tool-versions; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break pyproject.toml, leak go.mod, or affect production Cargo.toml; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual project-discovery anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`project-discovery`, `software-architecture`, `software-engineering`, `technical-documentation`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper project-discovery techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Official project-discovery project documentation; discover the canonical URL from the project repository before authoring. Do not invent a URL.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

library/skills/stack-detect/SKILL.md — detect the real stack from manifests before routing; do not guess from a word in the request.

## Open questions

None.
