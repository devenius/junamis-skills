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

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

cancellation, idempotency, logging and cross-platform compatibility. This capability is part of the `cli-development` family in the `developer-tooling` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: subcommands/flags/args; interactive prompts/non-TTY; JSON output/exit codes; config precedence/env; cancellation/idempotency; logging/errors; packaging/completions/updates.

## Activation boundary

- Positive: in a cli-development project, this task must produce “cancellation, idempotency, logging and cross-platform compatibility”; inspect subcommands/flags/args and interactive prompts/non-TTY first.
- Positive: an existing cli-development project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad cli-development redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `security` or `software-engineering` rather than this one.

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

1. **Discover.** Inspect subcommands/flags/args and interactive prompts/non-TTY; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use JSON output/exit codes and config precedence/env to capture what exists before changing it.
3. **Bound.** Confirm the task is `cli-development-operations`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “cancellation, idempotency, logging and cross-platform compatibility”; preserve cancellation/idempotency and keep unrelated refactoring out.
5. **Verify.** Use logging/errors plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured subcommands/flags/args; unverified interactive prompts/non-TTY; missing rollback for JSON output/exit codes; unsafe production or shared-environment change affecting config precedence/env.
- Verify cancellation/idempotency before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our cli-development project, we need to cancellation, idempotency, logging and cross-platform compatibility; here are the current subcommands/flags/args and interactive prompts/non-TTY.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `security` or `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version cli-development project with JSON output/exit codes; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break config precedence/env, leak cancellation/idempotency, or affect production logging/errors; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual cli-development anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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
