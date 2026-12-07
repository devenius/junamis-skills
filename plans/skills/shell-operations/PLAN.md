---
id: shell-operations
status: planned
kind: capability
category: languages
family: shell
title: "process handling, pipelines, dry runs and safe filesystem operations"
updated: 2026-12-07
---

# `shell-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

process handling, pipelines, dry runs and safe filesystem operations. This capability is part of the `shell` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: quoting and word splitting; set -euo pipefail and traps; exit codes and stderr; input validation and safe temp files; pipelines and process groups; dry-run/idempotency; POSIX vs bash portability.

## Activation boundary

- Positive: in a shell project, this task must produce “process handling, pipelines, dry runs and safe filesystem operations”; inspect quoting and word splitting and set -euo pipefail and traps first.
- Positive: an existing shell project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad shell redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `linux` or `software-engineering` rather than this one.

## Topics to author

- process handling
- pipelines
- dry runs
- safe filesystem operations
- quoting and word splitting
- set -euo pipefail and traps
- exit codes and stderr
- input validation and safe temp files
- pipelines and process groups
- dry-run/idempotency
- POSIX vs bash portability
- Discovery: how to establish the current shell version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which shell sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the process handling, pipelines, dry runs and safe filesystem operations outcome.

## Likely workflow

1. **Discover.** Inspect quoting and word splitting and set -euo pipefail and traps; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use exit codes and stderr and input validation and safe temp files to capture what exists before changing it.
3. **Bound.** Confirm the task is `shell-operations`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “process handling, pipelines, dry runs and safe filesystem operations”; preserve pipelines and process groups and keep unrelated refactoring out.
5. **Verify.** Use dry-run/idempotency plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured quoting and word splitting; unverified set -euo pipefail and traps; missing rollback for exit codes and stderr; unsafe production or shared-environment change affecting input validation and safe temp files.
- Verify pipelines and process groups before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our shell project, we need to process handling, pipelines, dry runs and safe filesystem operations; here are the current quoting and word splitting and set -euo pipefail and traps.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `linux` or `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version shell project with exit codes and stderr; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break input validation and safe temp files, leak pipelines and process groups, or affect production dry-run/idempotency; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual shell anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`linux`, `shell`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper shell techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.gnu.org/software/bash/manual/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
