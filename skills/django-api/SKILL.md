---
name: django-api
description: "Use for Django REST framework API work: choosing plain Django views versus DRF, designing serializer contracts and validation, composing viewsets and routers, pagination, filtering, throttling, error shapes, versioning, permissions integration and OpenAPI schema generation. One Django family capability; it does not own Django project structure, ORM/migrations, authentication policy or deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: django
  category: backend
  kind: capability
---

# Django API

## Purpose and activation

Django has two HTTP layers: plain views that render templates or return `JsonResponse`, and Django REST framework (DRF), which adds serializers, content negotiation, viewsets, routers, authentication/permission hooks, throttling, pagination and schema generation. Most API defects live where those layers disagree: a serializer that accepts a field the model should own, a list endpoint that issues one query per row, a throttle backed by per-process memory, an error body that changes shape between validation and permission failures, or an OpenAPI document that describes an endpoint the code no longer serves.

The outcome is an endpoint whose serializer contract, queryset query count, throttle scope, permission boundary and generated schema agree, with tests covering validation errors, denial and pagination boundaries.

Activate when:

- the task adds or changes a DRF serializer, view, viewset, router, filter, paginator, throttle or schema;
- a Django JSON endpoint needs to be moved to or from DRF;
- API error shape, versioning or OpenAPI needs a decision;
- a permission or throttle requirement changes the API surface;
- an API regression could be a serializer, queryset or settings issue.

Do not activate for model design or migrations, project layout, deployment or identity protocol design; route those as below.

Version anchor, verified on 2026-12-08: Django REST framework 3.18.3 (2026-10-06) is the current release; it requires Python 3.10+ and supports Django 5.2, 6.0 and 6.1. drf-spectacular 0.30.0 (2026-07-06) is the current schema generator. Django 6.1.4 is the current Django release. These are orientation points: read the installed versions from the environment or lockfile.

## When not to use

- **Project layout, settings modules, app boundaries**: use `django-architecture`.
- **Models, migrations, transactions or query optimization as the primary problem**: use `django-data`.
- **Authentication, authorization policy, sessions, CSRF or admin hardening**: use `django-security`; this skill consumes permissions, it does not define policy.
- **Serving, static files, workers or release configuration**: use `django-deployment`.
- **Framework-independent contract design** (resources, status codes, error envelope, versioning policy): use `api-design-rest` or `api-design-versioning`.
- **OIDC/OAuth, token formats or credential storage**: use `authentication*`.
- **A broad Django task not yet classified**: start with `django`.
- **A live API incident**: stabilize and roll back first with `reliability-incident-response`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `djangorestframework`, `django`, `drf-spectacular`, `django-filter` and Python versions from the environment or lockfile |
| Settings | `REST_FRAMEWORK` dict: renderers, parsers, authentication, permissions, pagination, throttling, filters, schema class |
| Routing | `urls.py`, routers, `DefaultRouter` versus `SimpleRouter`, prefixes, basenames, format suffixes, versioning scheme |
| Serializers | `Serializer` versus `ModelSerializer`, explicit fields, read-only/write-only, nested writers, `source`, validators |
| Views | `APIView`, generic views, `ViewSet` actions, `@action`, `get_queryset`, `get_serializer_class`, permission classes |
| Queryset | `select_related`/`prefetch_related`, filtering, ordering, pagination interaction |
| Errors | Custom exception handler, default DRF error shape, status code choices, production traceback exposure |
| Schema | `spectacular` settings, `extend_schema` use, schema URL, CI diff |
| Cache | `CACHES['default']` backend for throttling; shared across workers? |
| Acceptance | One observable check per change: a failing serializer test, query-count assertion, throttle test or schema diff |

Discovery commands (report "not run" if no interpreter exists):

```bash
python -V
python -c "import django, rest_framework; print(django.get_version(), rest_framework.VERSION)"
python manage.py spectacular --file schema.yml --validate
rg -n "REST_FRAMEWORK|serializer_class|get_queryset|permission_classes|throttle|pagination_class|router.register|@action" --glob '*.py' .
```

## Workflow

1. **Read the existing API shape.** Inspect URLs, routers, viewsets and serializers. Record DRF/Django versions and the settings that affect rendering, pagination and throttling.
2. **Capture the contract.** Fetch the endpoint or generate the schema and record current request/response fields, status codes and pagination. A baseline makes the diff reviewable.
3. **Fix the data path first.** Add the needed `select_related`/`prefetch_related`, assert the query count, and verify list/detail behavior before changing serializer shape.
4. **Implement validation and writes.** Put invariants in the serializer or a domain service; wrap multi-object writes in `transaction.atomic`; return field-addressable errors.
5. **Bound traffic and access.** Configure throttle scopes and rates, confirm the cache is shared, and check that pagination, filters and cursors do not conflict. Integrate the project's permission classes; do not invent policy here.
6. **Regenerate and diff the schema.** Run the schema command, review the diff for breaking changes, and test 400, 401, 403, 404 and 429 paths.
7. **Report.** State changed endpoints, query-count evidence, throttle settings, schema diff and any client migration required.

### Plain Django views versus DRF

| Need | Plain Django | DRF |
|---|---|---|
| Server-rendered HTML | Yes, natural | Possible but adds indirection |
| Small JSON endpoint with no auth/throttle/pagination | `JsonResponse` is enough | Overhead unless the contract will grow |
| Content negotiation, browsable API | No | Yes |
| Serializer validation and error dictionaries | Manual | Built in |
| Viewset/router conventions, pagination, throttling, permissions | Manual | Built in |
| Fine-grained control of the response body | Direct | Renderer/serializer pipeline |

Rule: choose DRF when the endpoint needs a reusable contract (validation, pagination, permissions, schema) and plain Django when the response is simple and stable. Do not mix two error formats in one API.

### View composition

| Choice | Use when | Watch |
|---|---|---|
| `APIView` | One or two methods with custom logic | You own every HTTP concern |
| Generic views | Standard CRUD over a queryset/serializer | Implicit behavior in `get_queryset`, `perform_create` |
| `ViewSet` + router | A resource with several actions sharing a queryset/permissions | Action-level overrides; route names are generated |
| `@action(detail=...)` | Non-CRUD operation on a resource | Schema and permission must be declared per action |
| Function view + `@api_view` | Tiny endpoints or legacy style | Easy to omit pagination/permissions |

## Correctness, security and operations

**Correctness.** Serializer fields are a contract: `fields = "__all__"` makes every future model field writable by default, including sensitive ones. Declare explicit fields, mark server-owned fields `read_only=True`, and separate input from output serializers when they differ. Validation belongs in `validate_<field>` and `validate()`; raise DRF's `ValidationError` with a field-addressable dictionary. Nested writes need explicit `create`/`update` inside `transaction.atomic`, with partial-update semantics tested. A viewset's `get_queryset` is also the authorization boundary for object lookups: filter by tenant/owner there or in `get_object`, not in the template.

**Pagination.** `PageNumberPagination` is simple but unstable when rows change between pages; `CursorPagination` needs a unique, immutable ordering and cannot jump to a page. Cap `page_size_query_param` so clients cannot request an unbounded page. Apply pagination to every list endpoint, including actions with `detail=False`.

**Filtering and ordering.** Use `django-filter` backends and allow-list ordering fields. Accepting arbitrary `?ordering=` exposes unindexed columns and internal fields. Unknown query parameters should be ignored consistently or rejected explicitly; pick one policy.

**Throttling.** DRF's throttles are rate policy, not a security control: the docs state they are not protection against brute force or denial of service and that the built-in implementations use non-atomic cache operations with race conditions. `AnonRateThrottle` keys on IP, `UserRateThrottle` on user (IP fallback), `ScopedRateThrottle` on `throttle_scope`. In a multi-process deployment, `LocMemCache` gives each worker its own counters, multiplying the effective rate; use a shared cache. `Retry-After` is emitted only when a throttle implements `wait()`.

**Permissions.** DRF permission classes (`IsAuthenticated`, `IsAdminUser`, `DjangoModelPermissions`, custom classes) are the integration point. Authentication schemes and policy design belong to `django-security`/`authentication*`. Object-level checks belong in `has_object_permission` or an explicit `get_object`; a list endpoint needs queryset scoping, because object permissions never run for the list.

**Errors.** DRF's default error body is a dict keyed by field plus `detail` for exceptions. A custom exception handler can normalize it, but it must preserve status codes and not leak tracebacks. Decide 400 (validation), 401 (unauthenticated), 403 (denied), 404 (missing or hidden), 409 (conflict) and 422 deliberately.

**Versioning and schema.** DRF supports URL, namespace, header and query-parameter versioning; pick one and document deprecation. Generate the schema from the code (`drf-spectacular`) and diff it in CI. A hand-written schema drifts; treat an unexpected diff as a review gate, not an auto-accept.

**Version-dependent advice.** DRF 3.18 changed list-serializer errors (`many=True`) from a list to a dict and dropped Django 4.2–5.1; clients parsing the old error shape break. drf-spectacular 0.30.0 added OpenAPI 3.2 schema validation. Field classes and defaults also change between DRF minors, so confirm each against the installed release rather than quoting it from memory.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| N+1 hidden by a small fixture | Query count grows with page size | `select_related`/`prefetch_related`, then assert with `django_assert_num_queries` |
| Writable nested serializer bypasses invariants | Partial updates create partial graphs or duplicates | Explicit `create`/`update` in `transaction.atomic`; cross-field validation tests |
| Throttle counters per worker | Effective rate is multiplied by process count | Shared cache backend; test across workers |
| Mass assignment | New sensitive field becomes writable via `__all__` | Explicit field lists, `read_only` for server-owned fields, a serializer-field diff test |
| Arbitrary ordering/filter injection | Unknown keys reach the ORM | Allow-list choices; reject unknown keys |
| Schema drift | Generated schema differs from the client contract | Regenerate in CI, review the diff, version the change |
| Inconsistent error shape | 400 is a dict, 403 is a string, 500 is HTML | One exception handler and an error envelope test for each status |
| Unbounded list | No pagination on a growing table | Paginate with a capped page size and stable ordering |
| Permission leak on list | Object permission passes but the list returns other tenants' rows | Scope `get_queryset` by tenant/owner and test per role |

## Verification and completion criteria

Run the project's commands and distinguish **passed**, **failed** and **not run**:

```bash
python manage.py check
python manage.py spectacular --file schema.yml --validate
pytest -q tests/test_<area>.py
```

Task-specific evidence:

- serializer tests for valid, invalid, partial and nested writes;
- a query-count assertion at realistic page size;
- endpoint tests for 400, 401, 403, 404 and 429;
- a schema diff showing only the intended change;
- a throttle test that fails when the shared cache is misconfigured (or a documented reason it cannot be tested).

Complete when:

- Django, DRF, drf-spectacular and Python versions are recorded;
- the endpoint's serializer contract, queryset, throttle scope and permission boundary are named;
- query counts and schema diff are shown;
- status-code choices are explained and client-visible breaking changes are called out;
- checks that ran are reported; unrun checks are labeled as residual risk.

## Related first-party skills

- `django` (family entry), `django-data`, `django-security`, `django-architecture`, `django-deployment` — the other Django capabilities.
- `api-design-rest`, `api-design-versioning` — contract and compatibility policy this skill implements.
- `authentication`, `authentication-authorization` — identity and policy consumed by permission classes.
- `backend-http-api`, `backend-validation`, `backend-data-access` — framework-independent server concerns.
- `database-performance`, `postgresql-queries` — explain plans and indexes when the queryset is the bottleneck.
- `testing`, `testing-contract` — test strategy and contract testing.
- `python` (planned) — language and typing conventions; record the gap.

## External recommendations

None. This skill relies on official Django, DRF and drf-spectacular documentation plus the first-party skills above. First-party fallback: `django-api` references and the `django` family entry.

## Sources

- Django REST framework, *Release notes* (3.18.3, 2026-10-06; 3.18.0 dropped Django 4.2–5.1 and changed list errors to dict). https://www.django-rest-framework.org/community/release-notes/ — accessed 2026-12-08.
- Django REST framework on PyPI (3.18.3; Python 3.10+, Django ≥ 5.2). https://pypi.org/project/djangorestframework/ — accessed 2026-12-08.
- DRF, *Serializers* (fields, validation, nested writes). https://www.django-rest-framework.org/api-guide/serializers/ — accessed 2026-12-08.
- DRF, *Viewsets* and *Routers*. https://www.django-rest-framework.org/api-guide/viewsets/ and https://www.django-rest-framework.org/api-guide/routers/ — accessed 2026-12-08.
- DRF, *Pagination* (page-number versus cursor). https://www.django-rest-framework.org/api-guide/pagination/ — accessed 2026-12-08.
- DRF, *Throttling* (cache dependency, `NUM_PROXIES`, race conditions, not a security measure). https://www.django-rest-framework.org/api-guide/throttling/ — accessed 2026-12-08.
- DRF, *Schemas* and *Versioning*. https://www.django-rest-framework.org/api-guide/schemas/ and https://www.django-rest-framework.org/api-guide/versioning/ — accessed 2026-12-08.
- DRF, *Exceptions* and *Permissions*. https://www.django-rest-framework.org/api-guide/exceptions/ and https://www.django-rest-framework.org/api-guide/permissions/ — accessed 2026-12-08.
- drf-spectacular 0.30.0 documentation and changelog (2026-07-06; `extend_schema`, OpenAPI 3.2 validation). https://drf-spectacular.readthedocs.io/en/latest/ — accessed 2026-12-08.
- Django, *Database access optimization*. https://docs.djangoproject.com/en/6.1/topics/db/optimization/ — accessed 2026-12-08.

The dated register is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Serializers and validation](references/serializers-and-validation.md) | Designing the contract, validation, nested writes or output filtering |
| [Viewsets and routing](references/viewsets-and-routing.md) | Choosing view types, structuring routers, actions and permission hooks |
| [Pagination, filtering and throttling](references/pagination-filtering-throttling.md) | Bounding lists, allow-listing filters, sizing throttle scopes and caches |
| [Schema and versioning](references/schema-and-versioning.md) | Generating/diffing OpenAPI, choosing a versioning scheme or deprecating a field |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
