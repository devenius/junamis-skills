# Viewsets and routing

DRF offers a spectrum from a bare `APIView` to a router-generated `ViewSet`. Pick the smallest abstraction that expresses the endpoint, and keep queryset, serializer and permissions visible.

## The spectrum

| Base | Gives you | Use when |
|---|---|---|
| `APIView` | `get`/`post`/... methods, negotiation, no CRUD defaults | Custom protocol, non-resource endpoint |
| `GenericAPIView` | `get_queryset`, `get_serializer`, `get_object`, filtering hooks | Shared helpers without canned actions |
| `ListCreateAPIView`, `RetrieveUpdateDestroyAPIView` | Standard collection/detail actions | Conventional CRUD |
| `ViewSet` | `list`, `create`, `retrieve`, `update`, `partial_update`, `destroy` | One resource with many actions |
| `GenericViewSet` + mixins | Only the actions you compose | You want explicit action sets |
| `ModelViewSet` | All six CRUD actions | Truly conventional resource |

`ModelViewSet` is convenient and opaque. If you override half its methods, drop to mixins or a plain generic view.

## Routers

```python
router = DefaultRouter()
router.register("orders", OrderViewSet, basename="order")
urlpatterns = [path("api/", include(router.urls))]
```

- `DefaultRouter` adds an API root view and format suffixes; `SimpleRouter` does not.
- `basename` is required when `queryset` is absent, and it determines the generated URL names (`order-list`, `order-detail`).
- A router generates one URL per action. Reverse with the generated names, not hand-written strings.
- `@action(detail=True, methods=["post"], url_path="refund")` adds a route; set `permission_classes`, `serializer_class` and schema annotations on the action explicitly, because it does not inherit everything you expect.

## Queryset as boundary

`get_queryset` is where both performance and authorization live:

```python
def get_queryset(self):
    return (
        Order.objects.filter(tenant=self.request.user.tenant)
        .select_related("customer")
        .prefetch_related("lines")
        .order_by("-created_at")
    )
```

- Object permissions run on detail actions; list actions need queryset scoping, because there is no object to check.
- A filter in the serializer or template is too late: another tenant's rows were already loaded.
- `get_object()` calls `get_queryset()` and then `check_object_permissions`; keep both paths honest.
- Filtering, ordering and pagination all mutate the same queryset. Verify their interaction instead of assuming.

## Serializer selection

```python
def get_serializer_class(self):
    if self.action in {"create", "update", "partial_update"}:
        return OrderWriteSerializer
    if self.action == "refund":
        return RefundSerializer
    return OrderReadSerializer
```

- Different actions usually need different contracts; a single serializer for everything leaks writable fields into reads.
- `get_serializer_context()` should carry only what the serializer needs (`request`, explicit precomputed values), not the whole view.

## Permissions integration

```python
class OrderViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsTenantMember]
    throttle_scope = "orders"

    @action(detail=True, methods=["post"], permission_classes=[IsStaff])
    def refund(self, request, pk=None):
        ...
```

- Declare policy at the view or action level; do not hide it in `dispatch`.
- Authentication classes come from settings; identity protocol design belongs to `django-security`/`authentication*`.
- Test each role against each action: anonymous, authenticated non-member, member, staff. A list endpoint that passes object tests can still leak.
- Throttle scopes on actions override viewset-level classes; verify the effective policy.

## Versioning and routing

Versioning can live in the URL (`/api/v1/`), a namespace, a header or a query parameter. Whichever you choose:

- one scheme per API, documented;
- deprecation signaled with headers, changelog and a removal date;
- routes for old and new versions can share a viewset only if the serializer contract is identical; otherwise split.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Wrong URL name | Router basename missing or duplicate | Explicit unique `basename`, reverse by generated name |
| Cross-tenant object access | `get_queryset` unscoped, object permission only | Scope by tenant/owner in `get_queryset` |
| Action missing permission | `@action` did not inherit the intended class | Set `permission_classes` on the action |
| N+1 on list | No `select_related`/`prefetch_related` | Prefetch, assert query count |
| Schema shows wrong action shape | No `extend_schema` on a custom action | Annotate request/response per action |
| Filter changes cursor order | Cursor pagination without a stable unique ordering | Fix the ordering, test page boundaries |
| Two actions share a serializer | Write fields appear in read responses | `get_serializer_class` per action |
