---
id: message-queues-design
status: planned
kind: capability
category: data-persistence
family: message-queues
title: "delivery semantics, ordering, idempotency and outbox"
updated: 2026-12-07
---

# `message-queues-design` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

delivery semantics, ordering, idempotency and outbox. This capability is part of the `message-queues` family in the `data-persistence` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: delivery semantics/at-least-once; ordering/partition keys; idempotency/outbox; retries/backoff/dead letters; consumer concurrency/backpressure; lag/replay; tracing.

## Activation boundary

- Positive: in a message-queues project, this task must produce “delivery semantics, ordering, idempotency and outbox”; inspect delivery semantics/at-least-once and ordering/partition keys first.
- Positive: an existing message-queues project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad message-queues redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `observability` rather than this one.

## Topics to author

- delivery semantics
- ordering
- idempotency
- outbox
- delivery semantics/at-least-once
- ordering/partition keys
- idempotency/outbox
- retries/backoff/dead letters
- consumer concurrency/backpressure
- lag/replay
- tracing
- Discovery: how to establish the current message-queues version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which message-queues sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the delivery semantics, ordering, idempotency and outbox outcome.

## Likely workflow

1. **Discover.** Inspect delivery semantics/at-least-once and ordering/partition keys; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use idempotency/outbox and retries/backoff/dead letters to capture what exists before changing it.
3. **Bound.** Confirm the task is `message-queues-design`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “delivery semantics, ordering, idempotency and outbox”; preserve consumer concurrency/backpressure and keep unrelated refactoring out.
5. **Verify.** Use lag/replay plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured delivery semantics/at-least-once; unverified ordering/partition keys; missing rollback for idempotency/outbox; unsafe production or shared-environment change affecting retries/backoff/dead letters.
- Verify consumer concurrency/backpressure before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our message-queues project, we need to delivery semantics, ordering, idempotency and outbox; here are the current delivery semantics/at-least-once and ordering/partition keys.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `observability`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version message-queues project with idempotency/outbox; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break retries/backoff/dead letters, leak consumer concurrency/backpressure, or affect production lag/replay; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual message-queues anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `message-queues`, `observability`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper message-queues techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.rabbitmq.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
