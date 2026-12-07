---
id: go-web
status: planned
kind: framework
category: backend
family: go-web
title: "Build Go HTTP services with standard library and detected routers"
updated: 2026-12-07
---

# `go-web` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build Go HTTP services with standard library and detected routers. This framework is part of the `go-web` family in the `backend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `go-web-api`, `go-web-data`, `go-web-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: net/http and ServeMux; Gin/Echo/Chi; middleware and context; database/sql/sqlx; migrations/transactions; error mapping; health/cancellation/pprof; httptest.

## Activation boundary

- Positive: in a go-web project, this task must produce “Build Go HTTP services with standard library and detected routers”; inspect net/http and ServeMux and Gin/Echo/Chi first.
- Positive: an existing go-web project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad go-web redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `go` rather than this one.

## Topics to author

- net/http, Gin, Echo or Chi, middleware and context
- database/sql, migrations, transactions and errors
- health, cancellation, profiling and deployment
- net/http and ServeMux
- Gin/Echo/Chi
- middleware and context
- database/sql/sqlx
- migrations/transactions
- error mapping
- health/cancellation/pprof
- httptest
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.

## Likely workflow

1. **Discover.** Inspect net/http and ServeMux and Gin/Echo/Chi; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use middleware and context and database/sql/sqlx to capture what exists before changing it.
3. **Bound.** Confirm the task is `go-web`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Go HTTP services with standard library and detected routers”; preserve migrations/transactions and keep unrelated refactoring out.
5. **Verify.** Use error mapping plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured net/http and ServeMux; unverified Gin/Echo/Chi; missing rollback for middleware and context; unsafe production or shared-environment change affecting database/sql/sqlx.
- Verify migrations/transactions before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our go-web project, we need to Build Go HTTP services with standard library and detected routers; here are the current net/http and ServeMux and Gin/Echo/Chi.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `go`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version go-web project with middleware and context; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break database/sql/sqlx, leak migrations/transactions, or affect production error mapping; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual go-web anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `go`, `database`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper go-web techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://pkg.go.dev/net/http (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
