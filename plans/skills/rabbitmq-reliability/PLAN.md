---
id: rabbitmq-reliability
status: planned
kind: capability
category: data-persistence
family: rabbitmq
title: "publisher confirms, dead letters, retries and prefetch"
updated: 2026-12-07
---

# `rabbitmq-reliability` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

publisher confirms, dead letters, retries and prefetch. This capability is part of the `rabbitmq` family in the `data-persistence` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: exchanges/queues/bindings/routing keys; acknowledgments; publisher confirms; dead-letter exchanges/retries; prefetch/QoS; clustering/quorum queues; monitoring.

## Activation boundary

- Positive: in a rabbitmq project, this task must produce “publisher confirms, dead letters, retries and prefetch”; inspect exchanges/queues/bindings/routing keys and acknowledgments first.
- Positive: an existing rabbitmq project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad rabbitmq redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `message-queues` or `observability` rather than this one.

## Topics to author

- publisher confirms
- dead letters
- retries
- prefetch
- exchanges/queues/bindings/routing keys
- acknowledgments
- dead-letter exchanges/retries
- prefetch/QoS
- clustering/quorum queues
- monitoring
- Discovery: how to establish the current rabbitmq version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which rabbitmq sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the publisher confirms, dead letters, retries and prefetch outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect exchanges/queues/bindings/routing keys and acknowledgments; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use publisher confirms and dead-letter exchanges/retries to capture what exists before changing it.
3. **Bound.** Confirm the task is `rabbitmq-reliability`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “publisher confirms, dead letters, retries and prefetch”; preserve prefetch/QoS and keep unrelated refactoring out.
5. **Verify.** Use clustering/quorum queues plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured exchanges/queues/bindings/routing keys; unverified acknowledgments; missing rollback for publisher confirms; unsafe production or shared-environment change affecting dead-letter exchanges/retries.
- Verify prefetch/QoS before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our rabbitmq project, we need to publisher confirms, dead letters, retries and prefetch; here are the current exchanges/queues/bindings/routing keys and acknowledgments.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `message-queues` or `observability`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version rabbitmq project with publisher confirms; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break dead-letter exchanges/retries, leak prefetch/QoS, or affect production clustering/quorum queues; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual rabbitmq anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`message-queues`, `observability`, `rabbitmq`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper rabbitmq techniques, version notes and decision tables.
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
