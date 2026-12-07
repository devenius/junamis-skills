---
id: dynamodb-modeling
status: planned
kind: capability
category: data-persistence
family: dynamodb
title: "partition and sort keys, indexes and access patterns"
updated: 2026-12-07
---

# `dynamodb-modeling` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

partition and sort keys, indexes and access patterns. This capability belongs to the `dynamodb` family in the `data-persistence` category. It is independently selectable; it does not require the whole `dynamodb` family.



Technology anchors to verify against the installed version: partition/sort keys; GSI/LSI; access patterns/single-table design; conditional writes/optimistic locking; capacity on-demand/provisioned; consistency; backup/PITR.

## Activation boundary

- Positive: a task whose concrete outcome is “partition and sort keys, indexes and access patterns”.
- Positive: an existing project that needs this capability and has a discoverable dynamodb implementation.
- Negative: a broad dynamodb redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `aws` or `database`.

## Topics to author

- partition
- sort keys
- indexes
- access patterns
- partition/sort keys
- GSI/LSI
- access patterns/single-table design
- conditional writes/optimistic locking
- capacity on-demand/provisioned
- consistency
- backup/PITR
- Discovery: how to establish the current dynamodb version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which dynamodb sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the partition and sort keys, indexes and access patterns outcome.

## Likely workflow

1. **Discover.** Detect the database/engine version, schema and access path; measure or inspect the current behavior; apply the smallest safe change; verify with a copy or fixture; document rollback and data loss. For this plan, verify the concrete anchors: partition/sort keys; GSI/LSI; access patterns/single-table design; conditional writes/optimistic locking.
2. **Bound.** Confirm the task is `dynamodb-modeling` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Destructive migration; missing backup/rollback; lock contention; N+1 queries; tenant isolation gaps; unverified query plans.
- Specific anchors to verify before changing anything: capacity on-demand/provisioned; consistency; backup/PITR.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “partition and sort keys, indexes and access patterns” in a project that uses dynamodb; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `aws` or `database`; expect this skill not to activate.
- Compatibility: an older or mixed-version dynamodb project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to dynamodb, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
