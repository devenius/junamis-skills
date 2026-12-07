---
id: kafka
status: planned
kind: framework
category: data-persistence
family: kafka
title: "Build Kafka event-streaming systems"
updated: 2026-12-07
---

# `kafka` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build Kafka event-streaming systems. This framework belongs to the `kafka` family in the `data-persistence` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `kafka-design`, `kafka-reliability`, `kafka-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: topics/partitions/keys; schemas/compatibility; consumer groups/offsets; delivery/transactions/exactly-once limits; retention/replay; lag/security; Connect/Streams.

## Activation boundary

- Positive: a task whose concrete outcome is “Build Kafka event-streaming systems”.
- Positive: an existing project that needs this capability and has a discoverable kafka implementation.
- Negative: a broad kafka redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `message-queues` or `observability`.

## Topics to author

- topics, partitions, keys, schemas and consumer groups
- offsets, delivery, transactions and replay
- lag, retention, replication and security
- topics/partitions/keys
- schemas/compatibility
- consumer groups/offsets
- delivery/transactions/exactly-once limits
- retention/replay
- lag/security
- Connect/Streams
- schemas and compatibility
- delivery/transactions
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.

## Likely workflow

1. **Discover.** Detect the database/engine version, schema and access path; measure or inspect the current behavior; apply the smallest safe change; verify with a copy or fixture; document rollback and data loss. For this plan, verify the concrete anchors: topics/partitions/keys; schemas/compatibility; consumer groups/offsets; delivery/transactions/exactly-once limits.
2. **Bound.** Confirm the task is `kafka` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Destructive migration; missing backup/rollback; lock contention; N+1 queries; tenant isolation gaps; unverified query plans.
- Specific anchors to verify before changing anything: retention/replay; lag/security; Connect/Streams.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build Kafka event-streaming systems” in a project that uses kafka; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `message-queues` or `observability`; expect this skill not to activate.
- Compatibility: an older or mixed-version kafka project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to kafka, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`message-queues`, `observability`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper kafka techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://kafka.apache.org/documentation/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
