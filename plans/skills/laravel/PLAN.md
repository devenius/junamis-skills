---
id: laravel
status: planned
kind: framework
category: backend
family: laravel
title: "Build Laravel applications and APIs"
updated: 2026-12-07
---

# `laravel` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build Laravel applications and APIs. This framework is part of the `laravel` family in the `backend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `laravel-architecture`, `laravel-data`, `laravel-security`, `laravel-background`, `laravel-frontend-deploy`. The family must not require all of them.

Technology anchors to verify against the installed version: routes/controllers/middleware; service container/providers; Eloquent/relationships/transactions; migrations/seeders; policies/gates/validation; sessions/auth; queues/events/mail/scheduler; Blade/Inertia/assets.

## Activation boundary

- Positive: in a laravel project, this task must produce “Build Laravel applications and APIs”; inspect routes/controllers/middleware and service container/providers first.
- Positive: an existing laravel project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad laravel redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `php` rather than this one.

## Topics to author

- routes, controllers, middleware, services and service container
- Eloquent, migrations, transactions and query performance
- policies, gates, validation, sessions and auth
- jobs, events, mail, scheduler and queues
- Blade or Inertia, assets, tests and production setup
- routes/controllers/middleware
- service container/providers
- Eloquent/relationships/transactions
- migrations/seeders
- policies/gates/validation
- sessions/auth
- queues/events/mail/scheduler
- Blade/Inertia/assets
- Pest/PHPUnit

## Likely workflow

1. **Discover.** Inspect routes/controllers/middleware and service container/providers; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Eloquent/relationships/transactions and migrations/seeders to capture what exists before changing it.
3. **Bound.** Confirm the task is `laravel`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Laravel applications and APIs”; preserve policies/gates/validation and keep unrelated refactoring out.
5. **Verify.** Use sessions/auth plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured routes/controllers/middleware; unverified service container/providers; missing rollback for Eloquent/relationships/transactions; unsafe production or shared-environment change affecting migrations/seeders.
- Verify policies/gates/validation before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our laravel project, we need to Build Laravel applications and APIs; here are the current routes/controllers/middleware and service container/providers.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `php`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version laravel project with Eloquent/relationships/transactions; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break migrations/seeders, leak policies/gates/validation, or affect production sessions/auth; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual laravel anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `php`, `database`, `authentication`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper laravel techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://laravel.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
