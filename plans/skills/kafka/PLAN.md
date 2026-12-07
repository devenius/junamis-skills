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

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build Kafka event-streaming systems. This framework is part of the `kafka` family in the `data-persistence` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `kafka-design`, `kafka-reliability`, `kafka-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: topics/partitions/keys; schemas/compatibility; consumer groups/offsets; delivery/transactions/exactly-once limits; retention/replay; lag/security; Connect/Streams.

## Activation boundary

- Positive: in a kafka project, this task must produce “Build Kafka event-streaming systems”; inspect topics/partitions/keys and schemas/compatibility first.
- Positive: an existing kafka project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad kafka redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `message-queues` or `observability` rather than this one.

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

1. **Discover.** Inspect topics/partitions/keys and schemas/compatibility; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use consumer groups/offsets and delivery/transactions/exactly-once limits to capture what exists before changing it.
3. **Bound.** Confirm the task is `kafka`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Kafka event-streaming systems”; preserve retention/replay and keep unrelated refactoring out.
5. **Verify.** Use lag/security plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured topics/partitions/keys; unverified schemas/compatibility; missing rollback for consumer groups/offsets; unsafe production or shared-environment change affecting delivery/transactions/exactly-once limits.
- Verify retention/replay before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our kafka project, we need to Build Kafka event-streaming systems; here are the current topics/partitions/keys and schemas/compatibility.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `message-queues` or `observability`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version kafka project with consumer groups/offsets; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break delivery/transactions/exactly-once limits, leak retention/replay, or affect production lag/security; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual kafka anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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
