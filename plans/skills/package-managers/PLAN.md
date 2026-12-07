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

## Distinctive scope

Manage reproducible dependency installations. This domain belongs to the `package-managers` family in the `developer-tooling` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `package-managers-javascript`, `package-managers-other-ecosystems`. The family must not require all of them.

Technology anchors to verify against the installed version: lockfiles/overrides/resolutions; workspaces; peer dependencies; registry/auth config; provenance/integrity; reproducible installs; audit/upgrade.

## Activation boundary

- Positive: a task whose concrete outcome is “Manage reproducible dependency installations”.
- Positive: an existing project that needs this capability and has a discoverable package-managers implementation.
- Negative: a broad package-managers redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `software-engineering-dependency-management` or `security-supply-chain`.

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

1. **Discover.** Discover the repository workflow and developer environment; make the smallest reproducible tooling change; verify on a clean checkout; document the command and rollback. For this plan, verify the concrete anchors: lockfiles/overrides/resolutions; workspaces; peer dependencies; registry/auth config.
2. **Bound.** Confirm the task is `package-managers` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Non-reproducible setup; hidden global state; unsafe shell quoting; destructive cleanup; undocumented exit codes.
- Specific anchors to verify before changing anything: provenance/integrity; reproducible installs; audit/upgrade.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Manage reproducible dependency installations” in a project that uses package-managers; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `software-engineering-dependency-management` or `security-supply-chain`; expect this skill not to activate.
- Compatibility: an older or mixed-version package-managers project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to package-managers, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
