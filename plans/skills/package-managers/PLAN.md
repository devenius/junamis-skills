---
id: package-managers
status: planned
kind: domain
category: developer-tooling
family: package-managers
title: "Manage reproducible dependency installations"
updated: 2026-12-07
---

# `package-managers` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Manage reproducible dependency installations. This domain is part of the `package-managers` family in the `developer-tooling` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `package-managers-javascript`, `package-managers-other-ecosystems`. The family must not require all of them.

Technology anchors to verify against the installed version: lockfiles/overrides/resolutions; workspaces; peer dependencies; registry/auth config; provenance/integrity; reproducible installs; audit/upgrade.

## Activation boundary

- Positive: in a package-managers project, this task must produce “Manage reproducible dependency installations”; inspect lockfiles/overrides/resolutions and workspaces first.
- Positive: an existing package-managers project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad package-managers redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering-dependency-management` or `security-supply-chain` rather than this one.

## Topics to author

- pnpm, npm, Yarn, locks, overrides and workspaces
- pip or uv, Composer, Cargo, Maven and Gradle, lock and provenance handling
- lockfiles/overrides/resolutions
- workspaces
- peer dependencies
- registry/auth config
- provenance/integrity
- reproducible installs
- audit/upgrade
- lockfiles/overrides
- provenance
- registry configuration
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.

## Likely workflow

1. **Discover.** Inspect lockfiles/overrides/resolutions and workspaces; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use peer dependencies and registry/auth config to capture what exists before changing it.
3. **Bound.** Confirm the task is `package-managers`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Manage reproducible dependency installations”; preserve provenance/integrity and keep unrelated refactoring out.
5. **Verify.** Use reproducible installs plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured lockfiles/overrides/resolutions; unverified workspaces; missing rollback for peer dependencies; unsafe production or shared-environment change affecting registry/auth config.
- Verify provenance/integrity before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our package-managers project, we need to Manage reproducible dependency installations; here are the current lockfiles/overrides/resolutions and workspaces.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering-dependency-management` or `security-supply-chain`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version package-managers project with peer dependencies; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break registry/auth config, leak provenance/integrity, or affect production reproducible installs; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual package-managers anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`software-engineering-dependency-management`, `security-supply-chain`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper package-managers techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://pnpm.io/ (verify current version at authoring time)
- https://docs.npmjs.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
