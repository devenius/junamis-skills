---
id: django-data
status: planned
kind: capability
category: backend
family: django
title: "ORM, transactions, migrations and query optimization"
updated: 2026-12-07
---

# `django-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

ORM, transactions, migrations and query optimization. This capability is part of the `django` family in the `backend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: apps/models/views/templates; settings and environment; ORM/QuerySet/select_related/prefetch_related; transactions and migrations; middleware/sessions/CSRF; permissions/admin; DRF serializers/viewsets/throttling; WSGI/ASGI/static/workers.

## Activation boundary

- Positive: in a django project, this task must produce “ORM, transactions, migrations and query optimization”; inspect QuerySet laziness and select_related/prefetch_related first.
- Positive: an existing django project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad django redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `authentication` or `backend` rather than this one.

## Topics to author

- ORM
- transactions
- migrations
- query optimization
- QuerySet laziness
- select_related/prefetch_related
- transaction.atomic
- select_for_update
- F expressions
- bulk_create/bulk_update
- migrations and indexes
- QuerySet.explain
- Discovery: how to establish the current django version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which django sibling or cross-domain skill owns the rest.

## Likely workflow

1. **Discover.** Inspect QuerySet laziness and select_related/prefetch_related; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use transaction.atomic and select_for_update to capture what exists before changing it.
3. **Bound.** Confirm the task is `django-data`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “ORM, transactions, migrations and query optimization”; preserve F expressions and keep unrelated refactoring out.
5. **Verify.** Use bulk_create/bulk_update plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured QuerySet laziness; unverified select_related/prefetch_related; missing rollback for transaction.atomic; unsafe production or shared-environment change affecting select_for_update.
- Verify F expressions before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our django project, we need to ORM, transactions, migrations and query optimization; here are the current QuerySet laziness and select_related/prefetch_related.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `authentication` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version django project with transaction.atomic; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break select_for_update, leak F expressions, or affect production bulk_create/bulk_update; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual django anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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
