---
id: ecommerce-admin
status: planned
kind: capability
category: product-integrations
family: ecommerce
title: "access controls, audit logs and safe product management"
updated: 2026-12-07
---

# `ecommerce-admin` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

access controls, audit logs and safe product management. This capability is part of the `ecommerce` family in the `product-integrations` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: catalog/variants/pricing; cart totals/promotions/tax; stock reservation/concurrency; orders/state machine; payment reconciliation/refunds; fulfillment/tracking/returns; admin/audit.

## Activation boundary

- Positive: in a ecommerce project, this task must produce “access controls, audit logs and safe product management”; inspect catalog/variants/pricing and cart totals/promotions/tax first.
- Positive: an existing ecommerce project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad ecommerce redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `authentication` or `backend` rather than this one.

## Topics to author

- access controls
- audit logs
- safe product management
- catalog/variants/pricing
- cart totals/promotions/tax
- stock reservation/concurrency
- orders/state machine
- payment reconciliation/refunds
- fulfillment/tracking/returns
- admin/audit
- Discovery: how to establish the current ecommerce version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which ecommerce sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the access controls, audit logs and safe product management outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect catalog/variants/pricing and cart totals/promotions/tax; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use stock reservation/concurrency and orders/state machine to capture what exists before changing it.
3. **Bound.** Confirm the task is `ecommerce-admin`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “access controls, audit logs and safe product management”; preserve payment reconciliation/refunds and keep unrelated refactoring out.
5. **Verify.** Use fulfillment/tracking/returns plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured catalog/variants/pricing; unverified cart totals/promotions/tax; missing rollback for stock reservation/concurrency; unsafe production or shared-environment change affecting orders/state machine.
- Verify payment reconciliation/refunds before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our ecommerce project, we need to access controls, audit logs and safe product management; here are the current catalog/variants/pricing and cart totals/promotions/tax.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `authentication` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version ecommerce project with stock reservation/concurrency; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break orders/state machine, leak payment reconciliation/refunds, or affect production fulfillment/tracking/returns; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual ecommerce anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`authentication`, `backend`, `database`, `ecommerce`, `email`, `frontend`, `notifications`, `payments`, `search`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper ecommerce techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.w3.org/TR/payment-request/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
