---
id: notifications-operations
status: planned
kind: capability
category: product-integrations
family: notifications
title: "rate limits, retries, privacy and status tracking"
updated: 2026-12-07
---

# `notifications-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

rate limits, retries, privacy and status tracking. This capability is part of the `notifications` family in the `product-integrations` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: channels/preferences; templates/localization; push/email/SMS/in-app; deduplication/rate limits; privacy/consent; delivery status/retries; provider adapters.

## Activation boundary

- Positive: in a notifications project, this task must produce “rate limits, retries, privacy and status tracking”; inspect channels/preferences and templates/localization first.
- Positive: an existing notifications project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad notifications redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `email` or `message-queues` rather than this one.

## Topics to author

- rate limits
- retries
- privacy
- status tracking
- channels/preferences
- templates/localization
- push/email/SMS/in-app
- deduplication/rate limits
- privacy/consent
- delivery status/retries
- provider adapters
- Discovery: how to establish the current notifications version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which notifications sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the rate limits, retries, privacy and status tracking outcome.

## Likely workflow

1. **Discover.** Inspect channels/preferences and templates/localization; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use push/email/SMS/in-app and deduplication/rate limits to capture what exists before changing it.
3. **Bound.** Confirm the task is `notifications-operations`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “rate limits, retries, privacy and status tracking”; preserve privacy/consent and keep unrelated refactoring out.
5. **Verify.** Use delivery status/retries plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured channels/preferences; unverified templates/localization; missing rollback for push/email/SMS/in-app; unsafe production or shared-environment change affecting deduplication/rate limits.
- Verify privacy/consent before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our notifications project, we need to rate limits, retries, privacy and status tracking; here are the current channels/preferences and templates/localization.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `email` or `message-queues`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version notifications project with push/email/SMS/in-app; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break deduplication/rate limits, leak privacy/consent, or affect production delivery status/retries; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual notifications anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`email`, `message-queues`, `mobile`, `notifications`, `realtime`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper notifications techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.w3.org/TR/notifications/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
