---
id: bullmq-reliability
status: planned
kind: capability
category: data-persistence
family: bullmq
title: "retries, idempotency, stalled jobs and failure recovery"
updated: 2026-12-07
---

# `bullmq-reliability` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

retries, idempotency, stalled jobs and failure recovery. This capability is part of the `bullmq` family in the `data-persistence` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: Queue/Worker/QueueEvents; concurrency/rate limits; delayed/repeatable jobs; attempts/backoff; stalled jobs/lock duration; graceful shutdown; metrics/Redis connections.

## Activation boundary

- Positive: in a bullmq project, this task must produce “retries, idempotency, stalled jobs and failure recovery”; inspect Queue/Worker/QueueEvents and concurrency/rate limits first.
- Positive: an existing bullmq project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad bullmq redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `message-queues` or `nodejs` rather than this one.

## Topics to author

- retries
- idempotency
- stalled jobs
- failure recovery
- Queue/Worker/QueueEvents
- concurrency/rate limits
- delayed/repeatable jobs
- attempts/backoff
- stalled jobs/lock duration
- graceful shutdown
- metrics/Redis connections
- Discovery: how to establish the current bullmq version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which bullmq sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the retries, idempotency, stalled jobs and failure recovery outcome.

## Likely workflow

1. **Discover.** Inspect Queue/Worker/QueueEvents and concurrency/rate limits; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use delayed/repeatable jobs and attempts/backoff to capture what exists before changing it.
3. **Bound.** Confirm the task is `bullmq-reliability`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “retries, idempotency, stalled jobs and failure recovery”; preserve stalled jobs/lock duration and keep unrelated refactoring out.
5. **Verify.** Use graceful shutdown plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Queue/Worker/QueueEvents; unverified concurrency/rate limits; missing rollback for delayed/repeatable jobs; unsafe production or shared-environment change affecting attempts/backoff.
- Verify stalled jobs/lock duration before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our bullmq project, we need to retries, idempotency, stalled jobs and failure recovery; here are the current Queue/Worker/QueueEvents and concurrency/rate limits.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `message-queues` or `nodejs`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version bullmq project with delayed/repeatable jobs; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break attempts/backoff, leak stalled jobs/lock duration, or affect production graceful shutdown; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual bullmq anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`bullmq`, `message-queues`, `nodejs`, `redis`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper bullmq techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.bullmq.io/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
