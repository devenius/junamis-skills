# Schema and versioning

An API without a generated schema drifts from its documentation. An API without a versioning policy breaks clients on the first field rename.

## OpenAPI with drf-spectacular

drf-spectacular (0.30.0, 2026-07-06) generates OpenAPI 3 from DRF views, serializers and routers.

```python
SPECTACULAR_SETTINGS = {
    "TITLE": "Orders API",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
}
```

```python
urlpatterns += [
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema")),
]
```

```bash
python manage.py spectacular --file schema.yml --validate
```

Workflow:

1. Generate the schema from the code, never hand-write it.
2. Commit the generated file (or its hash) and diff it in CI.
3. Review every diff: a new field, a widened enum or a changed status code is a client-visible change.
4. Use `@extend_schema` to correct what DRF cannot infer: request/response for custom actions, error responses, parameters and examples. Do not use it to describe behavior the code does not implement.
5. Validate the document (drf-spectacular 0.30.0 added OpenAPI 3.2 validation) and fail CI on errors.
6. Keep docs endpoints out of production or behind access control; a public schema is an information-disclosure decision.

```python
@extend_schema(
    request=RefundSerializer,
    responses={200: OrderReadSerializer, 409: ErrorSerializer},
    description="Refund a captured order.",
)
@action(detail=True, methods=["post"], permission_classes=[IsStaff])
def refund(self, request, pk=None):
    ...
```

## Versioning

DRF supports URL, namespace, header and query-parameter versioning. Choose one scheme for the whole API.

| Scheme | Example | Pros | Cons |
|---|---|---|---|
| URL path | `/api/v1/orders/` | Visible, cache-friendly, easy routing | URL churn; duplicated routes |
| Namespace | `include((urls, "v1"), namespace="v1")` | Clean URLconf split | Same URL, resolver complexity |
| Header | `Accept: application/json; version=1` | Stable URLs | Invisible in logs, harder to test |
| Query parameter | `?version=1` | Easy to try | Pollutes cache keys, easy to omit |

Rules:

- Version the contract, not every endpoint. A new version exists when a change is breaking.
- Prefer additive changes: new optional fields, new endpoints, new enum values that clients tolerate. Renaming, removing or retyping a field is breaking.
- Signal deprecation in the response (`Deprecation`, `Sunset` headers where appropriate), the changelog and the schema description with a removal date.
- Keep old versions served until the announced date; do not silently change the default.
- Test each supported version against the same behavior matrix (success, validation, denial, pagination).

## Compatibility review

- Optional request field added: compatible.
- Required request field added: breaking.
- Response field removed or renamed: breaking.
- Response field made nullable: usually breaking for strict clients.
- Enum value added: breaking for clients that reject unknown values; document.
- Default changed (page size, ordering, error shape): breaking.
- Status code changed (200 → 201, 400 → 422): breaking.

DRF 3.18's change of list-serializer errors from a list to a dict is an example of a library-level breaking change in an error shape; clients parsing it must be updated even if your views did not change.

## CI gate

```bash
python manage.py spectacular --file schema.yml --validate
git diff --exit-code schema.yml   # or compare against the published artifact
pytest -q tests/test_api_contract.py
```

An unexpected schema diff fails the build and forces a human decision. Auto-accepting the diff defeats the gate.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Docs show fields the API never returns | Hand-written schema or stale generated file | Regenerate from code in CI |
| Client breaks on a deploy | Field renamed/removed without a version bump | Additive change or new version |
| Custom action undocumented | No `extend_schema` on `@action` | Annotate request/response/parameters |
| Schema validation errors | Ambiguous serializer or missing type hints | Explicit serializer fields and `extend_schema` |
| Two versions share a viewset but not a contract | Copy-paste evolution | Split by version when the contract diverges |
| Public schema in production | Docs routes unprotected | Restrict or disable outside allowed environments |
