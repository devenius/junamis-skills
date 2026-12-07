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

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

bounce handling, unsubscribe, monitoring and test delivery. This capability is part of the `email` family in the `product-integrations` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: provider/template abstraction; queue/retry/idempotency; SPF/DKIM/DMARC; verification/reset tokens; bounces/complaints/unsubscribe; test transport; deliverability monitoring.

## Activation boundary

- Positive: in a email project, this task must produce “bounce handling, unsubscribe, monitoring and test delivery”; inspect provider/template abstraction and queue/retry/idempotency first.
- Positive: an existing email project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad email redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `message-queues` rather than this one.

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

1. **Discover.** Inspect provider/template abstraction and queue/retry/idempotency; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use SPF/DKIM/DMARC and verification/reset tokens to capture what exists before changing it.
3. **Bound.** Confirm the task is `email-operations`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “bounce handling, unsubscribe, monitoring and test delivery”; preserve bounces/complaints/unsubscribe and keep unrelated refactoring out.
5. **Verify.** Use test transport plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured provider/template abstraction; unverified queue/retry/idempotency; missing rollback for SPF/DKIM/DMARC; unsafe production or shared-environment change affecting verification/reset tokens.
- Verify bounces/complaints/unsubscribe before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our email project, we need to bounce handling, unsubscribe, monitoring and test delivery; here are the current provider/template abstraction and queue/retry/idempotency.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `message-queues`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version email project with SPF/DKIM/DMARC; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break verification/reset tokens, leak bounces/complaints/unsubscribe, or affect production test transport; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual email anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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
