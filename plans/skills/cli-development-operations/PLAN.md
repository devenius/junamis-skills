---
id: cli-development-operations
status: planned
kind: capability
category: developer-tooling
family: cli-development
title: "cancellation, idempotency, logging and cross-platform compatibility"
updated: 2026-12-07
---

# `cli-development-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

cancellation, idempotency, logging and cross-platform compatibility. This capability belongs to the `cli-development` family in the `developer-tooling` category. It is independently selectable; it does not require the whole `cli-development` family.



Technology anchors to verify against the installed version: subcommands/flags/args; interactive prompts/non-TTY; JSON output/exit codes; config precedence/env; cancellation/idempotency; logging/errors; packaging/completions/updates.

## Activation boundary

- Positive: a task whose concrete outcome is “cancellation, idempotency, logging and cross-platform compatibility”.
- Positive: an existing project that needs this capability and has a discoverable cli-development implementation.
- Negative: a broad cli-development redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `security` or `software-engineering`.

## Topics to author

- cancellation
- idempotency
- logging
- cross-platform compatibility
- subcommands/flags/args
- interactive prompts/non-TTY
- JSON output/exit codes
- config precedence/env
- cancellation/idempotency
- logging/errors
- packaging/completions/updates
- Discovery: how to establish the current cli-development version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which cli-development sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the cancellation, idempotency, logging and cross-platform compatibility outcome.

## Likely workflow

1. **Discover.** Discover the repository workflow and developer environment; make the smallest reproducible tooling change; verify on a clean checkout; document the command and rollback. For this plan, verify the concrete anchors: subcommands/flags/args; interactive prompts/non-TTY; JSON output/exit codes; config precedence/env.
2. **Bound.** Confirm the task is `cli-development-operations` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Non-reproducible setup; hidden global state; unsafe shell quoting; destructive cleanup; undocumented exit codes.
- Specific anchors to verify before changing anything: cancellation/idempotency; logging/errors; packaging/completions/updates.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “cancellation, idempotency, logging and cross-platform compatibility” in a project that uses cli-development; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `security` or `software-engineering`; expect this skill not to activate.
- Compatibility: an older or mixed-version cli-development project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to cli-development, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cli-development`, `security`, `software-engineering`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper cli-development techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://clig.dev/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
