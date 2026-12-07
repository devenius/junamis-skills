---
id: rust-web
status: planned
kind: framework
category: backend
family: rust-web
title: "Build Rust web services using detected frameworks"
updated: 2026-12-07
---

# `rust-web` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build Rust web services using detected frameworks. This framework is part of the `rust-web` family in the `backend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `rust-web-api`, `rust-web-data`, `rust-web-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: Axum/Actix extractors; middleware/tower; error types/IntoResponse; SQLx/Diesel pools/transactions; migrations; Tokio lifecycle; observability/security; integration tests.

## Activation boundary

- Positive: in a rust-web project, this task must produce “Build Rust web services using detected frameworks”; inspect Axum/Actix extractors and middleware/tower first.
- Positive: an existing rust-web project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad rust-web redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `rust` rather than this one.

## Topics to author

- Axum or Actix, extractors, middleware and error types
- SQLx or Diesel, pools, transactions and migrations
- Tokio lifecycle, observability, security and tests
- Axum/Actix extractors
- middleware/tower
- error types/IntoResponse
- SQLx/Diesel pools/transactions
- migrations
- Tokio lifecycle
- observability/security
- integration tests
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.

## Likely workflow

1. **Discover.** Inspect Axum/Actix extractors and middleware/tower; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use error types/IntoResponse and SQLx/Diesel pools/transactions to capture what exists before changing it.
3. **Bound.** Confirm the task is `rust-web`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Rust web services using detected frameworks”; preserve migrations and keep unrelated refactoring out.
5. **Verify.** Use Tokio lifecycle plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Axum/Actix extractors; unverified middleware/tower; missing rollback for error types/IntoResponse; unsafe production or shared-environment change affecting SQLx/Diesel pools/transactions.
- Verify migrations before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our rust-web project, we need to Build Rust web services using detected frameworks; here are the current Axum/Actix extractors and middleware/tower.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `rust`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version rust-web project with error types/IntoResponse; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break SQLx/Diesel pools/transactions, leak migrations, or affect production Tokio lifecycle; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual rust-web anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `rust`, `database`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper rust-web techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.rs/axum/latest/axum/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
