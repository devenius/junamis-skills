---
id: django
status: planned
kind: framework
category: backend
family: django
title: "Build Django applications and APIs"
updated: 2026-12-07
---

# `django` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build Django applications and APIs. This framework is part of the `django` family in the `backend` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `django-architecture`, `django-data`, `django-security`, `django-api`, `django-deployment`. The family must not require all of them.

Technology anchors to verify against the installed version: apps/models/views/templates; settings and environment; ORM/QuerySet/select_related/prefetch_related; transactions and migrations; middleware/sessions/CSRF; permissions/admin; DRF serializers/viewsets/throttling; WSGI/ASGI/static/workers.

## Activation boundary

- Positive: in a django project, this task must produce “Build Django applications and APIs”; inspect apps/models/views/templates and settings and environment first.
- Positive: an existing django project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad django redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `backend` or `python` rather than this one.

## Topics to author

- apps, models, views, templates and settings
- ORM, transactions, migrations and query optimization
- middleware, sessions, permissions, CSRF and admin
- Django REST Framework serializers, views, throttling and schema
- WSGI or ASGI, static files, workers and tests
- apps/models/views/templates
- settings and environment
- ORM/QuerySet/select_related/prefetch_related
- transactions and migrations
- middleware/sessions/CSRF
- permissions/admin
- DRF serializers/viewsets/throttling
- WSGI/ASGI/static/workers
- pytest-django

## Likely workflow

1. **Discover.** Inspect apps/models/views/templates and settings and environment; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use ORM/QuerySet/select_related/prefetch_related and transactions and migrations to capture what exists before changing it.
3. **Bound.** Confirm the task is `django`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build Django applications and APIs”; preserve middleware/sessions/CSRF and keep unrelated refactoring out.
5. **Verify.** Use permissions/admin plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured apps/models/views/templates; unverified settings and environment; missing rollback for ORM/QuerySet/select_related/prefetch_related; unsafe production or shared-environment change affecting transactions and migrations.
- Verify middleware/sessions/CSRF before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our django project, we need to Build Django applications and APIs; here are the current apps/models/views/templates and settings and environment.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `backend` or `python`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version django project with ORM/QuerySet/select_related/prefetch_related; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break transactions and migrations, leak middleware/sessions/CSRF, or affect production permissions/admin; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual django anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `python`, `database`, `authentication`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper django techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.djangoproject.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
