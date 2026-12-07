---
id: email-operations
status: planned
kind: capability
category: product-integrations
family: email
title: "bounce handling, unsubscribe, monitoring and test delivery"
updated: 2026-12-07
---

# `email-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

bounce handling, unsubscribe, monitoring and test delivery. This capability belongs to the `email` family in the `product-integrations` category. It is independently selectable; it does not require the whole `email` family.



Technology anchors to verify against the installed version: provider/template abstraction; queue/retry/idempotency; SPF/DKIM/DMARC; verification/reset tokens; bounces/complaints/unsubscribe; test transport; deliverability monitoring.

## Activation boundary

- Positive: a task whose concrete outcome is “bounce handling, unsubscribe, monitoring and test delivery”.
- Positive: an existing project that needs this capability and has a discoverable email implementation.
- Negative: a broad email redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `backend` or `message-queues`.

## Topics to author

- bounce handling
- unsubscribe
- monitoring
- test delivery
- provider/template abstraction
- queue/retry/idempotency
- SPF/DKIM/DMARC
- verification/reset tokens
- bounces/complaints/unsubscribe
- test transport
- deliverability monitoring
- Discovery: how to establish the current email version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which email sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the bounce handling, unsubscribe, monitoring and test delivery outcome.

## Likely workflow

1. **Discover.** Identify the provider, API version and event model; use test mode/sandbox; implement idempotent, verified integration paths; cover failure/replay/reconciliation; never use live credentials in tests. For this plan, verify the concrete anchors: provider/template abstraction; queue/retry/idempotency; SPF/DKIM/DMARC; verification/reset tokens.
2. **Bound.** Confirm the task is `email-operations` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unverified webhook signatures; duplicate charges/messages; out-of-order events; live credentials in tests; missing reconciliation.
- Specific anchors to verify before changing anything: bounces/complaints/unsubscribe; test transport; deliverability monitoring.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “bounce handling, unsubscribe, monitoring and test delivery” in a project that uses email; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `backend` or `message-queues`; expect this skill not to activate.
- Compatibility: an older or mixed-version email project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to email, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `email`, `message-queues`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper email techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.rfc-editor.org/rfc/rfc7208 (verify current version at authoring time)
- https://www.rfc-editor.org/rfc/rfc7489 (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
