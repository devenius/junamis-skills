---
id: dynamodb-operations
status: planned
kind: capability
category: data-persistence
family: dynamodb
title: "capacity, consistency, conditional writes and backups"
updated: 2026-12-07
---

# `dynamodb-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

capacity, consistency, conditional writes and backups. This capability is part of the `dynamodb` family in the `data-persistence` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: partition/sort keys; GSI/LSI; access patterns/single-table design; conditional writes/optimistic locking; capacity on-demand/provisioned; consistency; backup/PITR.

## Activation boundary

- Positive: in a dynamodb project, this task must produce “capacity, consistency, conditional writes and backups”; inspect partition/sort keys and GSI/LSI first.
- Positive: an existing dynamodb project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad dynamodb redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `aws` or `database` rather than this one.

## Topics to author

- capacity
- consistency
- conditional writes
- backups
- partition/sort keys
- GSI/LSI
- access patterns/single-table design
- conditional writes/optimistic locking
- capacity on-demand/provisioned
- backup/PITR
- Discovery: how to establish the current dynamodb version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which dynamodb sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the capacity, consistency, conditional writes and backups outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect partition/sort keys and GSI/LSI; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use access patterns/single-table design and conditional writes/optimistic locking to capture what exists before changing it.
3. **Bound.** Confirm the task is `dynamodb-operations`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “capacity, consistency, conditional writes and backups”; preserve capacity on-demand/provisioned and keep unrelated refactoring out.
5. **Verify.** Use consistency plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured partition/sort keys; unverified GSI/LSI; missing rollback for access patterns/single-table design; unsafe production or shared-environment change affecting conditional writes/optimistic locking.
- Verify capacity on-demand/provisioned before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our dynamodb project, we need to capacity, consistency, conditional writes and backups; here are the current partition/sort keys and GSI/LSI.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `aws` or `database`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version dynamodb project with access patterns/single-table design; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break conditional writes/optimistic locking, leak capacity on-demand/provisioned, or affect production consistency; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual dynamodb anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`aws`, `database`, `dynamodb`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper dynamodb techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
