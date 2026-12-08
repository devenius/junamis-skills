---
name: django
description: "Use for broad or mixed Django work: discovering the installed Django and Python versions and the active settings module; mapping project versus app structure, URLconf, views, middleware, the ORM and migrations; and selecting among the Django family capabilities. Entry point to the Django family; it does not replace REST framework API design, ORM query optimization, security review or deployment engineering."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: django
  category: backend
  kind: framework
---

# Django

## Purpose and activation

Django is a full-stack Python web framework: a settings object, an app registry, a URL resolver, a request/response cycle, an ORM with its own migration engine, and bundled apps for auth, sessions, admin and static files. Most production defects come from the seams between those parts — a management command run against the wrong settings module, an app whose `ready()` has an import-time side effect, a migration that rewrites a large table inside a deploy, a synchronous ORM call inside an async view, or a CSRF/proxy combination that works locally and fails behind a load balancer.

The outcome of this skill is a scoped Django change or review with: recorded Django/Python versions and settings module, a mapped project and app structure, one owning capability for the requested slice, and evidence from `manage.py check`, migration checks and focused request tests.

Activate when:

- the request names Django but the concern is not yet clear ("our Django app is slow", "make this production-ready");
- settings layout, app boundaries, URLs, views, middleware, ORM and migrations interact;
- a symptom could belong to application code, settings, the database or the proxy;
- an upgrade changes Django, Python or Django REST framework assumptions;
- the task spans more than one Django capability and must be routed.

Deactivate once the task resolves to one capability; load that child directly.

Version anchor, verified on 2026-12-08: Django 6.1.4 is the latest official release (security release, 2026-12-02). Django 6.1 supports Python 3.12, 3.13, 3.14 and 3.15 (3.15 added in 6.1.3); Django 6.0 supports 3.12–3.14; Django 5.2 LTS supports 3.10–3.14. Django REST framework 3.18.3 supports Python 3.10+ with Django 5.2, 6.0 and 6.1. These are orientation points, not the project's versions: always discover the installed set from the environment or lockfile.

## When not to use

- **A narrow child task**: use `django-architecture`, `django-data`, `django-security`, `django-api` or `django-deployment` directly.
- **Python language, typing, packaging or virtual-environment mechanics**: use `python` (planned); apply this skill's method and record the gap.
- **Database engine, schema or transaction mechanics**: use `postgresql*`, `database*` or `database-transactions`; Django's ORM adaptation stays here.
- **Identity protocols, token formats or authorization policy**: use `authentication*` or `authentication-authorization`.
- **Containers, CI/CD, infrastructure or release process**: use `devops*` or `django-deployment`.
- **A framework-independent API contract** (resources, status codes, error envelope, versioning policy): use `api-design-rest` or `api-design-versioning`.
- **A live incident**: stabilize and roll back with `reliability-incident-response` first; resume design after recovery.

## Project discovery

Record evidence; a tutorial-shaped memory of "a typical Django project" is not evidence.

| Area | Evidence to collect |
|---|---|
| Runtime | `python -V`; installed `django`, `djangorestframework`, `drf-spectacular`, `pytest-django` and database driver versions from the environment or lockfile |
| Settings | `DJANGO_SETTINGS_MODULE`; single module or split package; `manage.py` defaults; which module development, tests and production each use |
| Apps | `INSTALLED_APPS`, `AppConfig` classes, `ready()` side effects, local versus third-party apps, app labels |
| URLs | Root URLconf, `include()` boundaries, `app_name` and namespaces, trailing-slash policy, DRF routers |
| Request path | WSGI or ASGI entrypoint; middleware order; sync or async views; template and context-processor usage |
| Data | Models, managers, custom QuerySets, `select_related`/`prefetch_related` usage, database routers, migration state |
| Security | `DEBUG`, `ALLOWED_HOSTS`, `SECRET_KEY` source, `CSRF_TRUSTED_ORIGINS`, secure-cookie and proxy-header settings, auth backends, admin exposure |
| Async | Async views or middleware; sync ORM calls in async context; transactions across async boundaries |
| Quality gates | The exact formatter, linter, type-check, test and check commands CI runs, and which settings they use |
| Acceptance | One observable check per change: a failing test, a request/response pair, a migration diff or a system-check result |

Read-only discovery commands (run in the project environment; if no interpreter is available, report "not run"):

```bash
python -V
python -m django --version
python -c "import os; print(os.environ.get('DJANGO_SETTINGS_MODULE'))"
python manage.py check
python manage.py showmigrations
rg -n "INSTALLED_APPS|ROOT_URLCONF|MIDDLEWARE|DATABASES|CSRF_TRUSTED_ORIGINS|SECURE_|DEBUG\s*=" --glob '*.py' .
```

If the interpreter, settings module or entrypoint cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: which user or caller must complete which task, and how success is observed.
2. **Inventory the runtime.** Complete the discovery table. Confirm the Django/Python pair and the settings module before using any API or default.
3. **Map the project.** Read `manage.py`, the settings package, the root URLconf, `INSTALLED_APPS` and one representative vertical slice (URL → view → form/serializer → model).
4. **Classify the change.** Decide whether it is structure (`django-architecture`), data (`django-data`), trust (`django-security`), API (`django-api`) or release (`django-deployment`). Use the table below and name the siblings deliberately not loaded.
5. **Trace before editing.** Reproduce the request with the test client or a focused test; for a bug, follow the whole path and note where the observed behavior diverges.
6. **Apply the smallest integration change.** Adjust settings, URL inclusion, shared configuration or a cross-cutting adapter. Do not reimplement a child's query, auth or deployment logic inside the family entry.
7. **Verify and report.** Run `manage.py check`, `makemigrations --check --dry-run`, the focused tests and a request-level assertion. State versions, selected children, changed files, observed status/response and any migration or security risk left open.

### Child selection

All five children are ready and independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `django-architecture` | App boundaries, settings environments, service layers, signals, dependency direction or testable structure dominate | The question is purely a model, endpoint or deployment detail | `django`, `django-data` |
| `django-data` | Models, migrations, transactions, QuerySets, indexes or query-count optimization dominate | Only serializer shape or URL wiring changes | `database*`, `postgresql*` |
| `django-security` | Middleware, sessions, CSRF, permissions, admin hardening, secrets or auth integration dominate | The task is protocol design outside Django | `authentication*` |
| `django-api` | DRF serializers, viewsets, routers, pagination, filtering, throttling, error shapes, versioning or OpenAPI dominate | The task is plain template views or model design | `api-design-rest` |
| `django-deployment` | WSGI/ASGI serving, static files, workers, health checks, containers or release configuration dominate | The task is local application behavior | `devops*` |

### Project versus app structure

A **project** is the settings/URL/ASGI-WSGI container; an **app** is a reusable unit with models, views, templates, migrations and an `AppConfig`. Keep the distinction explicit: configuration belongs in the project package (`config/` or the project-named package), domain behavior in apps, and cross-app policy in a small shared module rather than in a random app. Prefer one app per bounded domain, not one app per technical layer. Admin registration belongs beside the model in that app's `admin.py`; admin exposure and hardening belong to `django-security`. Details and decision tables are in [project and apps](references/project-and-apps.md).

### Settings layout

Establish whether settings are a single module or a package (`settings/base.py`, `settings/dev.py`, `settings/prod.py`). Splitting is only useful when the environment-specific differences are real and the entrypoints (`manage.py`, `asgi.py`, `wsgi.py`, test config) agree on which module to import. Never make production behavior depend on a default that is silently inherited from development. See [project and apps](references/project-and-apps.md) for the layout table.

## Correctness, security and operations

**Correctness.** URL resolution is order-sensitive: the first matching pattern wins, and an `include()` without an `app_name` namespace collides with sibling apps that reuse the same view names. Reversing URLs by hard-coded paths breaks when the prefix changes; use `reverse()`/`{% url %}`. App registry side effects in `AppConfig.ready()` run during startup and in management commands, so keep them idempotent and free of database queries. Migrations are code: review the generated SQL with `sqlmigrate`, never edit an applied migration, and separate schema from data migrations.

**Security.** `DEBUG=True` discloses tracebacks, settings and SQL; it must be off in production, with `ALLOWED_HOSTS` set explicitly. `SECRET_KEY` and database credentials come from the environment or a secret store, never a committed default. `CSRF_TRUSTED_ORIGINS` entries include the scheme (for example `https://app.example.com`) and should list only real origins. Set `SECURE_PROXY_SSL_HEADER` only when a trusted proxy strips and rewrites the header; otherwise clients can spoof it. Cookie security flags, HSTS and SSL redirects are deployment settings that must match the actual TLS termination point. Use `manage.py check --deploy` as a starting check, not as proof.

**Performance.** QuerySet evaluation is lazy: slicing and iteration hit the database, and a template or serializer that walks a foreign key per row produces N+1 queries. Use `select_related` for single-valued relations and `prefetch_related` for many-valued ones, then measure query counts at realistic volume. Django 6.1 adds model field fetch modes (`QuerySet.fetch_mode()` with `FETCH_ONE`, `FETCH_PEERS` and `FETCH_RAISE`), which can reduce N+1 to two queries, but treat them as version-dependent and verify against the installed release. Paginate every unbounded list endpoint.

**Async boundaries.** Under ASGI, async views run on the event loop while the synchronous ORM API is async-unsafe and raises `SynchronousOnlyOperation` when called from an async context. Use the `a`-prefixed ORM methods (`aget`, `acreate`, `afilter`, `async for`) where available, or move a block of synchronous work into `sync_to_async()`. As of Django 6.1, transactions do not work in async mode: keep a transactional unit synchronous and call it with `sync_to_async()`. A sync middleware between an async server and an async view forces thread adaptation; measure before claiming an ASGI benefit.

**Version-dependent behavior.** Django 6.0 added built-in Content Security Policy support (`ContentSecurityPolicyMiddleware`, `SECURE_CSP`), template partials and the Tasks framework, and changed `DEFAULT_AUTO_FIELD` to default to `BigAutoField`. Django 6.1 added model field fetch modes, database-level `on_delete` options, a `MAILERS` setting and calendar versioning (the releases after 6.2 become Django 2028). Django REST framework 3.18 dropped Django 4.2–5.1 support and changed list-serializer errors to a dict format. Confirm each behavior against the installed versions instead of quoting it from memory.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong settings module | Commands behave differently from the deployed app; key flags differ between shells | Print the resolved module and flags; pass `--settings` explicitly; document the environment mapping |
| Unreviewed migration | `makemigrations` proposes a destructive or locking change; `sqlmigrate` shows a table rewrite | Use an expand/contract plan, rehearse on a copy, back up, and check `makemigrations --check` in CI |
| N+1 or unbounded queryset | Query-count test grows with row count; a page loads slowly at realistic volume | Add `select_related`/`prefetch_related`, pagination and a regression assertion |
| CSRF/proxy misconfiguration | Legitimate POSTs get 403 behind the balancer; forged origins are accepted | Reproduce through the real proxy path; set explicit trusted origins and correct secure-cookie settings; never disable CSRF globally |
| Secret or debug exposure | `SECRET_KEY`, credentials or tracebacks appear in a repo or response | Treat as a release blocker: rotate exposed secrets, redact evidence, verify settings per environment |
| Async/ORM mismatch | `SynchronousOnlyOperation`; event-loop lag under load | Use async ORM APIs or `sync_to_async`; keep transactions in a sync function |
| App-registry side effect | Imports fail during `migrate` or management commands; duplicate signals | Move work out of `ready()` or guard it; register signals in a single place |
| URL namespace collision | `reverse()` resolves to the wrong app or raises `NoReverseMatch` | Give each include an `app_name` and namespace, and reverse with `app:name` |

The diagnostic catalogue with commands is in [request path](references/request-path.md) and [models and migrations](references/models-and-migrations.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py check --deploy        # production settings only
pytest -q tests/test_<area>.py         # or python manage.py test <app>
```

Add task-specific evidence, adjusted to the project:

- a test-client request for success, validation failure and denied access;
- `sqlmigrate` output for every new migration, plus a rollback rehearsal on a copy;
- a query-count assertion for any list view or serializer changed;
- an async test for any async view, including a forced synchronous ORM call;
- a diff of the generated OpenAPI document when the API surface changes.

Complete when:

- Django, Python, DRF and driver versions and the settings module are recorded with evidence;
- project and app boundaries, URL flow and the owning child are named;
- one request path is traced end to end, including failure and denial;
- migrations are reviewed and their production risk stated;
- checks that ran are reported with results; unrun checks are labeled;
- multi-process, proxy, async and production-settings behavior that was not exercised is listed as residual risk.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `django-architecture`, `django-api`, `django-data`, `django-deployment`, `django-security` — select with the table above.
- `backend`, `backend-architecture`, `backend-configuration`, `backend-http-api`, `backend-data-access` — server-side context Django implements.
- `python` (planned) — language, typing and packaging; record the gap instead of inventing Python guidance.
- `postgresql*`, `database*`, `database-transactions`, `database-migrations` — engine, schema and transaction mechanics behind the ORM.
- `authentication*`, `authentication-authorization` — identity protocol and policy consumed by `django-security`.
- `api-design-rest`, `api-design-versioning` — framework-independent contract design for `django-api`.
- `devops*`, `devops-deployment` — infrastructure and release mechanics for `django-deployment`.
- `testing`, `testing-integration` — test strategy; this family owns Django-specific harness details.

## External recommendations

None. This skill relies on official Django and Django REST framework documentation plus the first-party skills above; no external skill is installed, bundled, required or implied. First-party fallback: this family, its references and the selected child.

## Sources

- Django, *Download Django* (latest official 6.1.4; support table incl. 5.2 LTS, 6.0, 6.1). https://www.djangoproject.com/download/ — accessed 2026-12-08.
- Django, *FAQ: Installation* (Python version support matrix). https://docs.djangoproject.com/en/6.1/faq/install/ — accessed 2026-12-08.
- Django, *Django 6.1 release notes* (2026-08-05; fetch modes, DB-level delete options, mailers, calendar versioning). https://docs.djangoproject.com/en/6.1/releases/6.1/ — accessed 2026-12-08.
- Django, *Django 6.0 release notes* (2025-12-03; CSP, template partials, Tasks, `DEFAULT_AUTO_FIELD` change). https://docs.djangoproject.com/en/6.1/releases/6.0/ — accessed 2026-12-08.
- Django, *Asynchronous support* (async views, async ORM, `SynchronousOnlyOperation`, transactions not supported in async mode as of 6.1). https://docs.djangoproject.com/en/6.1/topics/async/ — accessed 2026-12-08.
- Django, *Settings* (`DJANGO_SETTINGS_MODULE`, `--settings`). https://docs.djangoproject.com/en/6.1/topics/settings/ — accessed 2026-12-08.
- Django, *URL dispatcher* (namespaces, `include`, resolution order). https://docs.djangoproject.com/en/6.1/topics/http/urls/ — accessed 2026-12-08.
- Django, *Migrations* (`makemigrations`, `sqlmigrate`, `showmigrations`, data migrations). https://docs.djangoproject.com/en/6.1/topics/migrations/ — accessed 2026-12-08.
- Django, *Deployment checklist* and *Settings reference*. https://docs.djangoproject.com/en/6.1/howto/deployment/checklist/ and https://docs.djangoproject.com/en/6.1/ref/settings/ — accessed 2026-12-08.
- Django, *Security in Django* (CSRF, clickjacking, SSL/HTTPS). https://docs.djangoproject.com/en/6.1/topics/security/ — accessed 2026-12-08.
- Django, *Database access optimization* (`select_related`, `prefetch_related`, query-count awareness). https://docs.djangoproject.com/en/6.1/topics/db/optimization/ — accessed 2026-12-08.
- Django REST framework, *Release notes* (3.18.3, 2026-10-06; 3.18 requires Django 5.2+). https://www.django-rest-framework.org/community/release-notes/ — accessed 2026-12-08.

The dated register with per-claim anchors is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Project and apps](references/project-and-apps.md) | Laying out a project, choosing settings structure, deciding project versus app boundaries or wiring `AppConfig` |
| [Request path](references/request-path.md) | Tracing URL → middleware → view → template, debugging 403/404/500 responses, or reasoning about async views |
| [Models and migrations](references/models-and-migrations.md) | Reviewing ORM usage, planning a migration, or deciding whether a task belongs to `django-data` |
| [Family selection](references/family-selection.md) | Routing a mixed request to one child, composing with adjacent skills, or checking Django/Python/DRF compatibility |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim, or recording review evidence |
