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

## Distinctive scope

rate limits, retries, privacy and status tracking. This capability belongs to the `notifications` family in the `product-integrations` category. It is independently selectable; it does not require the whole `notifications` family.



Technology anchors to verify against the installed version: channels/preferences; templates/localization; push/email/SMS/in-app; deduplication/rate limits; privacy/consent; delivery status/retries; provider adapters.

## Activation boundary

- Positive: a task whose concrete outcome is “rate limits, retries, privacy and status tracking”.
- Positive: an existing project that needs this capability and has a discoverable notifications implementation.
- Negative: a broad notifications redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `email` or `message-queues`.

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

1. **Discover.** Identify the provider, API version and event model; use test mode/sandbox; implement idempotent, verified integration paths; cover failure/replay/reconciliation; never use live credentials in tests. For this plan, verify the concrete anchors: channels/preferences; templates/localization; push/email/SMS/in-app; deduplication/rate limits.
2. **Bound.** Confirm the task is `notifications-operations` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unverified webhook signatures; duplicate charges/messages; out-of-order events; live credentials in tests; missing reconciliation.
- Specific anchors to verify before changing anything: privacy/consent; delivery status/retries; provider adapters.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “rate limits, retries, privacy and status tracking” in a project that uses notifications; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `email` or `message-queues`; expect this skill not to activate.
- Compatibility: an older or mixed-version notifications project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to notifications, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
