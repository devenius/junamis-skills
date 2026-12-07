---
id: ecommerce
status: planned
kind: domain
category: product-integrations
family: ecommerce
title: "Build commerce systems with consistent business rules"
updated: 2026-12-07
---

# `ecommerce` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build commerce systems with consistent business rules. This domain belongs to the `ecommerce` family in the `product-integrations` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `ecommerce-catalog`, `ecommerce-cart`, `ecommerce-orders`, `ecommerce-fulfillment`, `ecommerce-admin`. The family must not require all of them.

Technology anchors to verify against the installed version: catalog/variants/pricing; cart totals/promotions/tax; stock reservation/concurrency; orders/state machine; payment reconciliation/refunds; fulfillment/tracking/returns; admin/audit.

## Activation boundary

- Positive: a task whose concrete outcome is “Build commerce systems with consistent business rules”.
- Positive: an existing project that needs this capability and has a discoverable ecommerce implementation.
- Negative: a broad ecommerce redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `frontend` or `backend`.

## Topics to author

- products, variants, categories, search and pricing
- totals, promotion rules, stock and concurrency
- order states, snapshots, payment reconciliation and refunds
- shipping, tracking, inventory and returns
- access controls, audit logs and safe product management
- catalog/variants/pricing
- cart totals/promotions/tax
- stock reservation/concurrency
- orders/state machine
- payment reconciliation/refunds
- fulfillment/tracking/returns
- admin/audit
- cart totals/promotions
- orders/payment reconciliation

## Likely workflow

1. **Discover.** Identify the provider, API version and event model; use test mode/sandbox; implement idempotent, verified integration paths; cover failure/replay/reconciliation; never use live credentials in tests. For this plan, verify the concrete anchors: catalog/variants/pricing; cart totals/promotions/tax; stock reservation/concurrency; orders/state machine.
2. **Bound.** Confirm the task is `ecommerce` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unverified webhook signatures; duplicate charges/messages; out-of-order events; live credentials in tests; missing reconciliation.
- Specific anchors to verify before changing anything: payment reconciliation/refunds; fulfillment/tracking/returns; admin/audit.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build commerce systems with consistent business rules” in a project that uses ecommerce; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `frontend` or `backend`; expect this skill not to activate.
- Compatibility: an older or mixed-version ecommerce project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to ecommerce, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `backend`, `database`, `payments`, `search`, `email`, `notifications`, `authentication`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
