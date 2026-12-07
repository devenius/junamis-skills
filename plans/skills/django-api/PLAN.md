---
id: django-api
status: planned
kind: capability
category: backend
family: django
title: "Django REST Framework serializers, views, throttling and schema"
updated: 2026-12-07
---

# `django-api` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Django REST Framework serializers, views, throttling and schema. This capability belongs to the `django` family in the `backend` category. It is independently selectable; it does not require the whole `django` family.



Technology anchors to verify against the installed version: apps/models/views/templates; settings and environment; ORM/QuerySet/select_related/prefetch_related; transactions and migrations; middleware/sessions/CSRF; permissions/admin; DRF serializers/viewsets/throttling; WSGI/ASGI/static/workers.

## Activation boundary

- Positive: a task whose concrete outcome is “Django REST Framework serializers, views, throttling and schema”.
- Positive: an existing project that needs this capability and has a discoverable django implementation.
- Negative: a broad django redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `authentication` or `backend`.

## Topics to author

- Django REST Framework serializers
- views
- throttling
- schema
- apps/models/views/templates
- settings and environment
- ORM/QuerySet/select_related/prefetch_related
- transactions and migrations
- middleware/sessions/CSRF
- permissions/admin
- DRF serializers/viewsets/throttling
- WSGI/ASGI/static/workers
- pytest-django
- Discovery: how to establish the current django version, configuration and constraints before changing this area.

## Likely workflow

1. **Discover.** Detect the framework, transport, validation and data layer; define the request/response contract; implement the smallest server path; cover denied and failure paths; run unit/integration checks. For this plan, verify the concrete anchors: apps/models/views/templates; settings and environment; ORM/QuerySet/select_related/prefetch_related; transactions and migrations.
2. **Bound.** Confirm the task is `django-api` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Missing input validation or authorization; unbounded queries; lost errors; non-idempotent retries; connection pool exhaustion; ungraceful shutdown.
- Specific anchors to verify before changing anything: middleware/sessions/CSRF; permissions/admin; DRF serializers/viewsets/throttling; WSGI/ASGI/static/workers.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Django REST Framework serializers, views, throttling and schema” in a project that uses django; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `authentication` or `backend`; expect this skill not to activate.
- Compatibility: an older or mixed-version django project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to django, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`authentication`, `backend`, `database`, `django`, `python`, `testing`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
