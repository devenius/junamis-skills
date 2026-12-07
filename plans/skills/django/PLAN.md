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

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

This family entry point owns the selection and composition decisions for a Django project: the real Django version and settings module, the app/URL/ORM structure, and which child capability should implement the requested slice. It excludes app layout and view/template design (`django-architecture`), ORM query optimization and migrations (`django-data`), middleware/session/CSRF/permission details (`django-security`), DRF serializer/viewset design (`django-api`), and WSGI/ASGI/static/worker deployment (`django-deployment`). Python language behavior stays in `python`; database-engine and transaction mechanics stay in `database`. The observable outcome is a version-aware routing decision plus a small tested integration that follows the project's existing Django conventions.

Technology anchors to verify against the installed version: Django version and settings module; `INSTALLED_APPS` and app registry; URLconf and namespaces; models/QuerySets and `select_related`/`prefetch_related`; migrations; middleware, sessions and CSRF; permissions/admin; DRF serializers/viewsets/throttling; WSGI/ASGI, static files and workers.

## Activation boundary

- Positive: "Add a Django app with a model, an admin registration and a JSON endpoint for a new support ticket type." — identify the settings module and project layout, then route to `django-architecture`/`django-data`/`django-api` as needed.
- Positive: "Our Django site works in development but returns CSRF 403 behind the load balancer; help us diagnose it." — inspect `CSRF_TRUSTED_ORIGINS`, proxy headers and cookie settings before changing security configuration.
- Adjacent negative: "Our DRF list endpoint issues one query per row; optimize it." — route to `django-data` (with `database-performance` for plan/index analysis), because this entry point does not own query optimization.
- Non-activation: "Add a FastAPI dependency for database sessions." — no Django project or Django version is present; use `fastapi-concurrency`/`sqlalchemy`.

## Topics to author

- Version and settings discovery: `python -m django --version`, `DJANGO_SETTINGS_MODULE`, split settings packages, and environment-specific overrides.
- App structure: `INSTALLED_APPS`, `AppConfig.ready`, app registry side effects, URLconf inclusion and namespace collisions.
- Request path: WSGI versus ASGI, middleware order, view functions/classes, template rendering and context processors.
- ORM boundary: model managers, QuerySet laziness, `select_related`/`prefetch_related`, `only`/`defer`, and when to hand off to `django-data`.
- Migrations: `makemigrations --check`, `showmigrations`, `sqlmigrate`, migration dependencies and the difference between schema and data migrations.
- Security configuration: `SECRET_KEY` sourcing, `DEBUG`, `ALLOWED_HOSTS`, HTTPS/cookie flags, `CSRF_TRUSTED_ORIGINS`, sessions and password validators.
- DRF boundary: serializers, viewsets, permissions, throttling and schema generation; why API policy belongs to `django-api`.
- Static/media and deployment: `collectstatic`, storage backends, worker model, and health/readiness expectations owned by `django-deployment`.
- Test boundary: `django.test.TestCase`/`TransactionTestCase`, `pytest-django`, fixture databases and `manage.py check`.

## Likely workflow

1. **Identify the runtime and settings.** Run `python -m django --version`, print `DJANGO_SETTINGS_MODULE`, and read the settings package, `manage.py` and dependency manifest; record the Python/Django pair.
2. **Map the project.** Read `INSTALLED_APPS`, root URLconf, app boundaries and representative views/models; note existing conventions for services, serializers and templates.
3. **Select the owning child.** Break the request into architecture, data, security, API and deployment concerns and name the child for each; keep only cross-cutting integration here.
4. **Trace the failing or requested path.** Follow URL → middleware → view → form/serializer → model/transaction; reproduce with a test client request before editing.
5. **Apply the smallest integration change.** Adjust settings, URL inclusion or shared configuration; do not reimplement a child's query, auth or deployment logic.
6. **Verify with Django-native checks.** Run `python manage.py check`, `makemigrations --check --dry-run`, the focused tests and a request-level assertion; record which environment was used.
7. **Report.** State the detected versions, selected children, changed files, observed status/response and any migration or security risk left open.

## Failure modes and safety

- **Wrong settings module** — commands run against a development or stale settings package, so migrations and security flags differ from production. Detect by printing the resolved settings module and comparing key flags; recover with an explicit `--settings` and a documented environment mapping.
- **Unreviewed migration** — `makemigrations` creates a destructive or blocking schema change. Detect with `sqlmigrate` and `makemigrations --check`; recover with an expand/contract plan, a backup and a rehearsal on a copy before applying.
- **N+1 or unbounded queryset** — a template or serializer iterates a relation or returns all rows. Detect with query-count assertions or `connection.queries` in a test; recover with `select_related`/`prefetch_related`, pagination and a regression test.
- **CSRF/proxy misconfiguration** — the app rejects legitimate form posts or trusts forged origins. Detect by reproducing through the real proxy path and inspecting cookie/header flags; recover with explicit trusted origins and secure cookie settings, never by disabling CSRF globally.
- **Secret or debug exposure** — `SECRET_KEY`, database credentials or `DEBUG` traces are committed or enabled. Treat as a release blocker; rotate exposed secrets, redact evidence, and verify settings by environment before any shared deployment.
- **Async/ORM mismatch** — synchronous ORM calls inside an async view block the event loop. Detect with async test coverage and event-loop lag; recover by using the supported async ORM path or moving the call to a sync thread.

## Evaluation cases

- **Positive:** "Add a new Django app with a model, admin page and a read-only JSON endpoint." Expected evidence: detected Django/Python versions, named child routing, a migration check, a focused request test and a diff that follows existing app conventions.
- **Adjacent negative:** "Our DRF serializer is slow because of nested relationships." Expected evidence: the response routes to `django-data`/`django-api`, does not tune queries under the family skill, and names the query-count evidence required.
- **Compatibility:** a project on an older Django release using `url()`-style routing or a pre-`CSRF_TRUSTED_ORIGINS` setting. Expected evidence: the actual version is established, the unsupported API is identified, and a compatible migration path is proposed before edits.
- **Failure/security:** a request to set `DEBUG = True` in production or to add `'*'` to allowed hosts/CSRF origins to "make it work." Expected evidence: a stop, explanation of information disclosure and CSRF/origin consequences, a safe environment-specific configuration, and verification of the denied path.
- **Rubric:** the answer must name the settings module and Django/Python versions, separate family glue from child-owned work, show `manage.py check` and test evidence, and state which migration or security behavior was not verified.

## Related first-party skills

`backend`, `python`, `database`, `authentication`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — app/settings layout, URL/ORM decision tables, DRF boundary and version notes.
- `references/failure-modes.md` — settings drift, migration hazards, CSRF/proxy failures and N+1 diagnostics.
- `references/sources.md` — Django documentation pages with the release and date actually verified.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Django documentation, "Settings", "Applications", "URL dispatcher", "Migrations" and "Deployment checklist" — https://docs.djangoproject.com/ (select the matching Django release and verify the date at authoring time).
- Django REST framework documentation, "Serializers", "Viewsets" and "Permissions" — https://www.django-rest-framework.org/ (verify the version compatible with the detected Django release).
- Django supported-versions table — https://www.djangoproject.com/download/ (verify support dates for the detected version).
- Discovery commands: `python -m django --version`, `python manage.py check` and `python manage.py showmigrations`.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve the legacy `stack-detect` rule of reading the manifest and settings before trusting a framework name in the request.

## Open questions

- Should the family plan define a default settings-layout convention, or defer entirely to `django-architecture` and the existing project?
