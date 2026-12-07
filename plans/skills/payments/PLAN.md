---
id: payments
status: planned
kind: integration
category: product-integrations
family: payments
title: "Build trustworthy payment integrations"
updated: 2026-12-07
---

# `payments` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build trustworthy payment integrations. This integration is part of the `payments` family in the `product-integrations` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `payments-checkout`, `payments-webhooks`, `payments-billing`, `payments-providers`, `payments-security`. The family must not require all of them.

Technology anchors to verify against the installed version: PaymentIntent/checkout state machine; pricing integrity/server authority; webhook signatures/idempotency/reconciliation; subscriptions/invoices/refunds/dunning; provider abstraction Stripe/Paystack/Flutterwave; PCI scope/test mode; failed payments.

## Activation boundary

- Positive: in a payments project, this task must produce “Build trustworthy payment integrations”; inspect PaymentIntent/checkout state machine and pricing integrity/server authority first.
- Positive: an existing payments project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad payments redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `security` rather than this one.

## Topics to author

- intent creation, pricing integrity and state machines
- signatures, idempotency, reconciliation and out-of-order events
- subscriptions, invoices, refunds and failed payments
- Stripe, Paystack, Flutterwave or detected gateway
- avoid card handling, protect secrets and test mode separation
- PaymentIntent/checkout state machine
- pricing integrity/server authority
- webhook signatures/idempotency/reconciliation
- subscriptions/invoices/refunds/dunning
- provider abstraction Stripe/Paystack/Flutterwave
- PCI scope/test mode
- failed payments
- checkout state machines
- webhook signatures and idempotency

## Likely workflow

1. **Discover.** Inspect PaymentIntent/checkout state machine and pricing integrity/server authority; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use webhook signatures/idempotency/reconciliation and subscriptions/invoices/refunds/dunning to capture what exists before changing it.
3. **Bound.** Confirm the task is `payments`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build trustworthy payment integrations”; preserve provider abstraction Stripe/Paystack/Flutterwave and keep unrelated refactoring out.
5. **Verify.** Use PCI scope/test mode plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured PaymentIntent/checkout state machine; unverified pricing integrity/server authority; missing rollback for webhook signatures/idempotency/reconciliation; unsafe production or shared-environment change affecting subscriptions/invoices/refunds/dunning.
- Verify provider abstraction Stripe/Paystack/Flutterwave before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our payments project, we need to Build trustworthy payment integrations; here are the current PaymentIntent/checkout state machine and pricing integrity/server authority.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `security`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version payments project with webhook signatures/idempotency/reconciliation; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break subscriptions/invoices/refunds/dunning, leak provider abstraction Stripe/Paystack/Flutterwave, or affect production PCI scope/test mode; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual payments anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `security`, `api-design-webhooks`, `testing`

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

library/skills/payments/SKILL.md — provider discovery, test mode, idempotency, verified webhooks, declined/refunded/disputed paths, no live charge.

## Open questions

None.
