---
id: payments-checkout
status: planned
kind: capability
category: product-integrations
family: payments
title: "intent creation, pricing integrity and state machines"
updated: 2026-12-07
---

# `payments-checkout` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

intent creation, pricing integrity and state machines. This capability is part of the `payments` family in the `product-integrations` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: PaymentIntent/checkout state machine; pricing integrity/server authority; webhook signatures/idempotency/reconciliation; subscriptions/invoices/refunds/dunning; provider abstraction Stripe/Paystack/Flutterwave; PCI scope/test mode; failed payments.

## Activation boundary

- Positive: in a payments project, this task must produce “intent creation, pricing integrity and state machines”; inspect PaymentIntent/checkout state machine and pricing integrity/server authority first.
- Positive: an existing payments project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad payments redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `api-design-webhooks` or `backend` rather than this one.

## Topics to author

- intent creation
- pricing integrity
- state machines
- PaymentIntent/checkout state machine
- pricing integrity/server authority
- webhook signatures/idempotency/reconciliation
- subscriptions/invoices/refunds/dunning
- provider abstraction Stripe/Paystack/Flutterwave
- PCI scope/test mode
- failed payments
- Discovery: how to establish the current payments version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which payments sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the intent creation, pricing integrity and state machines outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect PaymentIntent/checkout state machine and pricing integrity/server authority; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use webhook signatures/idempotency/reconciliation and subscriptions/invoices/refunds/dunning to capture what exists before changing it.
3. **Bound.** Confirm the task is `payments-checkout`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “intent creation, pricing integrity and state machines”; preserve provider abstraction Stripe/Paystack/Flutterwave and keep unrelated refactoring out.
5. **Verify.** Use PCI scope/test mode plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured PaymentIntent/checkout state machine; unverified pricing integrity/server authority; missing rollback for webhook signatures/idempotency/reconciliation; unsafe production or shared-environment change affecting subscriptions/invoices/refunds/dunning.
- Verify provider abstraction Stripe/Paystack/Flutterwave before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our payments project, we need to intent creation, pricing integrity and state machines; here are the current PaymentIntent/checkout state machine and pricing integrity/server authority.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `api-design-webhooks` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version payments project with webhook signatures/idempotency/reconciliation; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break subscriptions/invoices/refunds/dunning, leak provider abstraction Stripe/Paystack/Flutterwave, or affect production PCI scope/test mode; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual payments anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`api-design-webhooks`, `backend`, `payments`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper payments techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.stripe.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
