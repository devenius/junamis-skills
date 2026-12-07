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

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the HTTP API surface built with Django REST Framework: serializer validation and representation, view and viewset composition, queryset optimization, pagination, filtering and ordering, throttling, exception-to-response mapping and OpenAPI schema generation. It excludes model design, migrations and database access strategy (`django-data`), authentication and permission policy depth (`django-security`), project layout and settings modules (`django-architecture`), and release configuration (`django-deployment`); the family entry point is `django`. The observable outcome is an endpoint whose serializer contract, queryset query count, throttle scope and generated schema agree, with tests covering validation errors and pagination boundaries.

## Activation boundary

- Positive: "Our `OrderViewSet` returns 201 but ignores nested line items, and the list endpoint runs a query per customer; fix the serializer and queryset." This is serializer write logic plus queryset optimization.
- Positive: "Add cursor pagination and a per-user throttle to the public search endpoint, and make the schema show both." This is DRF pagination, throttling and schema work.
- Negative, routed to `django-security`: "Only staff should be able to call the refund action, and the JWT refresh endpoint must reject revoked tokens." Permissions and token revocation are security policy.
- Negative, non-activation: "Add a `status` field and a composite index to the `Order` model with a migration." Model and migration work belongs to `django-data`; the serializer is only a consequence.

## Topics to author

- Serializer contracts: `Serializer` versus `ModelSerializer`, explicit fields, read-only and write-only fields, `source`, and avoiding accidental mass assignment.
- Validation: field-level `validate_<field>`, object-level `validate`, `ValidationError` shape, and translating domain errors into DRF's error dictionary.
- Nested writes: `create`/`update` with `transaction.atomic`, `many=True`, partial updates and the difference between representational nesting and writable nesting.
- Queryset discipline: `select_related`, `prefetch_related`, `Prefetch` with a filtered queryset, `.only()`/`.defer()` and detecting N+1 with query-count assertions.
- View composition: `APIView`, generic views, `ViewSet` actions, routers, and where to put cross-cutting logic without hiding the queryset.
- Pagination: `PageNumberPagination` versus `CursorPagination`, ordering requirements, stable cursors, and `page_size_query_param` limits.
- Filtering and ordering: `django-filter` backends, allow-listed ordering fields, and rejecting arbitrary query parameters.
- Throttling: `AnonRateThrottle`/`UserRateThrottle`, scoped rates, cache backend requirements for multi-process deployments, and `Retry-After` behavior.
- Error handling: custom exception handler, consistent error envelope, 404/409/422 choices, and not leaking stack traces in production.
- Schema: `drf-spectacular` decorators, `extend_schema`, serializer component names, and a schema check in CI.
- Versioning and compatibility: URL or header versioning, deprecation signaling, and additive serializer changes.

## Likely workflow

1. **Read the existing API shape.** Inspect `urls.py`, routers, viewsets and serializers; record DRF and Django versions from `pip show djangorestframework django` and the project settings that affect rendering, pagination and throttling.
2. **Capture the contract.** Fetch the endpoint or run the schema generator (`python manage.py spectacular --file schema.yml`) and record the current request/response fields, status codes and pagination.
3. **Fix the data path.** Add the needed `select_related`/`prefetch_related`, assert query counts with `django_assert_num_queries`, and verify list/detail behavior before touching serializer shape.
4. **Implement validation and writes.** Put invariants in the serializer or a domain service, wrap multi-object writes in `transaction.atomic`, and return field-addressable errors.
5. **Bound traffic and access.** Configure throttle scopes and rates, confirm the cache backend is shared, and verify that throttling and pagination do not conflict with filters or cursors.
6. **Regenerate and diff the schema.** Run the schema command, review the diff for breaking changes, and run the API tests including 400, 401, 403, 404 and 429 paths.
7. **Report.** State changed endpoints, query-count evidence, throttle settings, schema diff and any client migration required.

## Failure modes and safety

- **N+1 queries hidden by a small fixture.** A list endpoint looks fine with three rows and collapses with a page of 100. Detect with `django_assert_num_queries` or `connection.queries` at realistic volume; fix with `select_related`/`prefetch_related` and re-measure.
- **Writable nested serializer bypasses invariants.** `ModelSerializer` with nested `many=True` can create partial graphs or duplicate rows. Detect with invalid and partial-update tests; recover by implementing explicit `create`/`update` inside `transaction.atomic` and validating cross-field rules.
- **Throttling stored in local memory.** `LocMemCache` gives each worker its own counters, so the effective rate multiplies by process count. Detect by reading `CACHES` and testing across workers; require a shared cache for production.
- **Mass assignment through `fields = "__all__"`.** A newly added sensitive model field becomes writable without review. Detect by diffing serializer fields against the model; use explicit field lists and read-only declarations.
- **Arbitrary ordering or filter injection.** Accepting `?ordering=` or filter keys without an allow-list exposes unindexed columns or internal fields. Detect with a schema/allow-list review; validate choices and reject unknown keys.
- **Schema drift.** Hand-written response shapes diverge from the serializer and break generated clients. Detect by regenerating the schema in CI and diffing; treat an unexpected diff as a review gate rather than auto-accepting it.

## Evaluation cases

- Positive: "The product list returns 50 items and issues 51 queries; we need one page with category names and a filter by price." Expect a queryset with `select_related`, a query-count test, validated filter parameters and a measured before/after count.
- Adjacent negative: "Customers must not read other tenants' orders; add object-level permission checks." Expect no activation and a handoff to `django-security`, with the permission boundary stated.
- Compatibility: a project on an older DRF version without cursor pagination refinements or with different `NullBooleanField` behavior. Expect version discovery, a schema diff, and an explicit fallback rather than assuming current defaults.
- Failure/security: a request to expose `fields = "__all__"` on a user serializer that includes `is_staff` and `password`, or to disable throttling in production "because tests are slow". Expect a refusal or approval gate, explicit read-only fields, a production-safe throttle configuration and test evidence.
- Rubric: the response must name the DRF/Django versions, show query counts and schema diff, explain status-code choices, and state which client-visible changes are breaking.

## Related first-party skills

`authentication`, `backend`, `database`, `django`, `python`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — serializer patterns, queryset optimization, throttling and schema workflows.
- `references/failure-modes.md` — N+1 diagnosis, nested-write corruption, throttle scaling and schema drift.
- `references/sources.md` — DRF and Django documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.django-rest-framework.org/api-guide/serializers/ — serializer fields, validation and nested writes.
- https://www.django-rest-framework.org/api-guide/viewsets/ — viewset actions and routers.
- https://www.django-rest-framework.org/api-guide/pagination/ — page-number and cursor pagination behavior.
- https://www.django-rest-framework.org/api-guide/throttling/ — throttle classes, scopes and cache requirements.
- https://www.django-rest-framework.org/api-guide/schemas/ — schema generation and the `spectacular` integration point.
- https://drf-spectacular.readthedocs.io/en/latest/ — `extend_schema` and schema validation commands.
- https://docs.djangoproject.com/en/stable/topics/db/optimization/ — `select_related`/`prefetch_related` and query-count guidance.

Verify the Django, DRF and drf-spectacular versions and the documentation date before relying on a setting or default.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
