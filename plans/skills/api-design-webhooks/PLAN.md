---
id: api-design-webhooks
status: planned
kind: capability
category: product-integrations
family: api-design
title: "signature verification, replay protection and retries"
updated: 2026-12-07
---

# `api-design-webhooks` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

signature verification, replay protection and retries. This capability is part of the `api-design` family in the `product-integrations` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: resource modeling; HTTP status/errors/problem details; pagination/filtering/versioning; GraphQL schema/resolvers/complexity/auth; gRPC protobuf/deadlines/streams; webhooks/signatures/replay; OpenAPI contract tests.

## Activation boundary

- Positive: in a api-design project, this task must produce “signature verification, replay protection and retries”; inspect HMAC signature and timestamp/replay window first.
- Positive: an existing api-design project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad api-design redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `security` rather than this one.

## Topics to author

- signature verification
- replay protection
- retries
- HMAC signature
- timestamp/replay window
- idempotency key
- retry/backoff
- event IDs
- ordering
- dead-letter
- secret rotation
- endpoint verification
- payload schema/versioning
- Discovery: how to establish the current api-design version, configuration and constraints before changing this area.

## Likely workflow

1. **Discover.** Inspect HMAC signature and timestamp/replay window; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use idempotency key and retry/backoff to capture what exists before changing it.
3. **Bound.** Confirm the task is `api-design-webhooks`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “signature verification, replay protection and retries”; preserve event IDs and keep unrelated refactoring out.
5. **Verify.** Use ordering plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured HMAC signature; unverified timestamp/replay window; missing rollback for idempotency key; unsafe production or shared-environment change affecting retry/backoff.
- Verify event IDs before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our api-design project, we need to signature verification, replay protection and retries; here are the current HMAC signature and timestamp/replay window.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `security`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version api-design project with idempotency key; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break retry/backoff, leak event IDs, or affect production ordering; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual api-design anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`api-design`, `backend`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper api-design techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://spec.openapis.org/oas/latest.html (verify current version at authoring time)
- https://graphql.org/learn/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
