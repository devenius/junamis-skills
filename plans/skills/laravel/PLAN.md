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

Build Laravel applications and APIs. This framework belongs to the `laravel` family in the `backend` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `laravel-architecture`, `laravel-data`, `laravel-security`, `laravel-background`, `laravel-frontend-deploy`. The family must not require all of them.

Technology anchors to verify against the installed version: routes/controllers/middleware; service container/providers; Eloquent/relationships/transactions; migrations/seeders; policies/gates/validation; sessions/auth; queues/events/mail/scheduler; Blade/Inertia/assets.

## Activation boundary

- Positive: a task whose concrete outcome is “Build Laravel applications and APIs”.
- Positive: an existing project that needs this capability and has a discoverable laravel implementation.
- Negative: a broad laravel redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `backend` or `php`.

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

1. **Discover.** Detect the framework, transport, validation and data layer; define the request/response contract; implement the smallest server path; cover denied and failure paths; run unit/integration checks. For this plan, verify the concrete anchors: routes/controllers/middleware; service container/providers; Eloquent/relationships/transactions; migrations/seeders.
2. **Bound.** Confirm the task is `laravel` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Missing input validation or authorization; unbounded queries; lost errors; non-idempotent retries; connection pool exhaustion; ungraceful shutdown.
- Specific anchors to verify before changing anything: policies/gates/validation; sessions/auth; queues/events/mail/scheduler; Blade/Inertia/assets.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build Laravel applications and APIs” in a project that uses laravel; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `backend` or `php`; expect this skill not to activate.
- Compatibility: an older or mixed-version laravel project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to laravel, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
