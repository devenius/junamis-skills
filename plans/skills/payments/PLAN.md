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

## Distinctive scope

Build trustworthy payment integrations. This integration belongs to the `payments` family in the `product-integrations` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `payments-checkout`, `payments-webhooks`, `payments-billing`, `payments-providers`, `payments-security`. The family must not require all of them.

Technology anchors to verify against the installed version: PaymentIntent/checkout state machine; pricing integrity/server authority; webhook signatures/idempotency/reconciliation; subscriptions/invoices/refunds/dunning; provider abstraction Stripe/Paystack/Flutterwave; PCI scope/test mode; failed payments.

## Activation boundary

- Positive: a task whose concrete outcome is “Build trustworthy payment integrations”.
- Positive: an existing project that needs this capability and has a discoverable payments implementation.
- Negative: a broad payments redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `backend` or `security`.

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

1. **Discover.** Identify the provider, API version and event model; use test mode/sandbox; implement idempotent, verified integration paths; cover failure/replay/reconciliation; never use live credentials in tests. For this plan, verify the concrete anchors: PaymentIntent/checkout state machine; pricing integrity/server authority; webhook signatures/idempotency/reconciliation; subscriptions/invoices/refunds/dunning.
2. **Bound.** Confirm the task is `payments` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unverified webhook signatures; duplicate charges/messages; out-of-order events; live credentials in tests; missing reconciliation.
- Specific anchors to verify before changing anything: provider abstraction Stripe/Paystack/Flutterwave; PCI scope/test mode; failed payments.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build trustworthy payment integrations” in a project that uses payments; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `backend` or `security`; expect this skill not to activate.
- Compatibility: an older or mixed-version payments project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to payments, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
