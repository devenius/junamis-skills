---
id: kafka-reliability
status: planned
kind: capability
category: data-persistence
family: kafka
title: "offsets, delivery, transactions and replay"
updated: 2026-12-07
---

# `kafka-reliability` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

offsets, delivery, transactions and replay. This capability is part of the `kafka` family in the `data-persistence` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: topics/partitions/keys; schemas/compatibility; consumer groups/offsets; delivery/transactions/exactly-once limits; retention/replay; lag/security; Connect/Streams.

## Activation boundary

- Positive: in a kafka project, this task must produce “offsets, delivery, transactions and replay”; inspect group.id and consumer group and enable.auto.commit=false first.
- Positive: an existing kafka project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad kafka redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `message-queues` or `observability` rather than this one.

## Topics to author

- offsets
- delivery
- transactions
- replay
- group.id and consumer group
- enable.auto.commit=false
- manual offset commit
- rebalance listener
- idempotent producer
- transactional.id and read_committed
- EOS limits
- __consumer_offsets
- DLQ
- replay by offset/timestamp

## Likely workflow

1. **Discover.** Inspect group.id and consumer group and enable.auto.commit=false; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use manual offset commit and rebalance listener to capture what exists before changing it.
3. **Bound.** Confirm the task is `kafka-reliability`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “offsets, delivery, transactions and replay”; preserve idempotent producer and keep unrelated refactoring out.
5. **Verify.** Use transactional.id and read_committed plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured group.id and consumer group; unverified enable.auto.commit=false; missing rollback for manual offset commit; unsafe production or shared-environment change affecting rebalance listener.
- Verify idempotent producer before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our kafka project, we need to offsets, delivery, transactions and replay; here are the current group.id and consumer group and enable.auto.commit=false.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `message-queues` or `observability`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version kafka project with manual offset commit; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break rebalance listener, leak idempotent producer, or affect production transactional.id and read_committed; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual kafka anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`kafka`, `message-queues`, `observability`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
