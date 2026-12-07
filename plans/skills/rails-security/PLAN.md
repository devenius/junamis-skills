---
id: rails-security
status: planned
kind: capability
category: backend
family: rails
title: "auth, strong parameters, CSRF and authorization"
updated: 2026-12-07
---

# `rails-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

auth, strong parameters, CSRF and authorization. This capability is part of the `rails` family in the `backend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: controllers/routes/models/views; Active Record associations/validations; migrations/transactions; strong parameters/CSRF; authentication/authorization; Active Job/cache; system/request tests; deployment.

## Activation boundary

- Positive: in a rails project, this task must produce “auth, strong parameters, CSRF and authorization”; inspect controllers/routes/models/views and Active Record associations/validations first.
- Positive: an existing rails project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad rails redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `authentication` or `backend` rather than this one.

## Topics to author

- auth
- strong parameters
- CSRF
- authorization
- controllers/routes/models/views
- Active Record associations/validations
- migrations/transactions
- strong parameters/CSRF
- authentication/authorization
- Active Job/cache
- system/request tests
- deployment
- Discovery: how to establish the current rails version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which rails sibling or cross-domain skill owns the rest.

## Likely workflow

1. **Discover.** Inspect controllers/routes/models/views and Active Record associations/validations; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use migrations/transactions and strong parameters/CSRF to capture what exists before changing it.
3. **Bound.** Confirm the task is `rails-security`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “auth, strong parameters, CSRF and authorization”; preserve authentication/authorization and keep unrelated refactoring out.
5. **Verify.** Use Active Job/cache plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured controllers/routes/models/views; unverified Active Record associations/validations; missing rollback for migrations/transactions; unsafe production or shared-environment change affecting strong parameters/CSRF.
- Verify authentication/authorization before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our rails project, we need to auth, strong parameters, CSRF and authorization; here are the current controllers/routes/models/views and Active Record associations/validations.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `authentication` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version rails project with migrations/transactions; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break strong parameters/CSRF, leak authentication/authorization, or affect production Active Job/cache; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual rails anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`authentication`, `backend`, `database`, `rails`, `ruby`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper rails techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://guides.rubyonrails.org/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
