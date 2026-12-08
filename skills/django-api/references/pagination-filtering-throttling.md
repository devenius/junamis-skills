# Pagination, filtering and throttling

These three settings decide how much work a client can ask for and how often. They interact: a filter that changes ordering breaks a cursor, and a throttle that keys on IP collapses behind a NAT or proxy.

## Pagination

```python
REST_FRAMEWORK = {
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
}
```

| Class | Behavior | Use when | Costs |
|---|---|---|---|
| `PageNumberPagination` | `?page=N`, fixed page size | Human navigation, stable small datasets | Rows shift between pages when data changes; deep offsets get slow |
| `LimitOffsetPagination` | `?limit=&offset=` | Clients that want arbitrary windows | Deep offsets; unbounded `limit` unless capped |
| `CursorPagination` | Opaque cursor over an ordered field | Large or changing feeds, infinite scroll | No page numbers; requires a unique, immutable ordering |

Rules:

- Set a default page size and cap `page_size_query_param` with `max_page_size`; otherwise a client can request the whole table.
- Cursor pagination requires a deterministic ordering (for example `-created_at, -id`). A non-unique ordering drops or repeats rows at page boundaries.
- Pagination must apply to every list action, including `@action(detail=False)`; DRF does not paginate automatically unless the view is configured to.
- Test the first page, the last page, an out-of-range page and an empty result.

## Filtering and ordering

```python
REST_FRAMEWORK = {
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.OrderingFilter",
    ]
}

class OrderViewSet(viewsets.ModelViewSet):
    filterset_fields = {"status": ["exact"], "created_at": ["gte", "lte"]}
    ordering_fields = ["created_at", "total"]
    ordering = ["-created_at"]
```

- Allow-list both filter keys and ordering fields. Arbitrary `?ordering=` exposes unindexed columns and internal fields.
- Filter on indexed columns for large tables; verify with an explain plan when performance matters (hand to `postgresql-queries`/`database-performance`).
- Validate choice-like parameters explicitly; an ignored typo silently returns all rows.
- Decide one policy for unknown parameters: ignore (DRF default) or reject. Document it.
- Filtering interacts with cursor pagination: the cursor field must remain in the ordering.

## Throttling

```python
REST_FRAMEWORK = {
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
        "rest_framework.throttling.ScopedRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "60/min",
        "user": "1000/day",
        "orders": "120/min",
    },
}
```

How it works:

- `AnonRateThrottle` keys on client IP; `UserRateThrottle` keys on user id with IP fallback; `ScopedRateThrottle` uses the view's `throttle_scope`.
- Client IP comes from `X-Forwarded-For` when present, else `REMOTE_ADDR`. Set `NUM_PROXIES` to the real proxy count; otherwise a client can spoof the header.
- Throttle state lives in Django's cache. `LocMemCache` is per process, so with N workers the effective rate is roughly N times the configured rate. Use a shared cache (Redis, Memcached, database) for multi-process deployments.
- Built-in throttles use non-atomic cache operations and can let a few extra requests through under concurrency. That is documented behavior, not a bug to paper over.
- `Retry-After` is sent only when the throttle implements `wait()`.

Boundaries:

- DRF throttling is a policy and abuse-deterrence tool. Its own documentation says it is not a security measure against brute force or denial of service; use edge rate limits, WAF and account lockout for that.
- Rate limits for expensive endpoints (search, export, upload) should be scoped lower than general API limits.
- Test with the throttle rate lowered, not with sleeps: assert the 429 body, the `Retry-After` header when present, and that the counter is shared across processes if the deployment claims it.

## Settings review checklist

```bash
python manage.py shell -c "from django.conf import settings; import json; print(json.dumps(settings.REST_FRAMEWORK, indent=2, default=str)); print(settings.CACHES)"
```

- Is there a global default page size and a maximum?
- Are ordering and filter fields allow-listed?
- Are throttle scopes named and rated per endpoint class?
- Is the cache shared in production?
- Is `NUM_PROXIES` correct for the real proxy chain?
- Do pagination, filters and ordering agree on a stable sort?

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Effective rate multiplies by worker count | `LocMemCache` throttle storage | Shared cache |
| Clients behind NAT blocked together | IP-keyed throttle | User-keyed throttle for authenticated traffic; document the NAT effect |
| Spoofed client IP | Trusting `X-Forwarded-For` without `NUM_PROXIES` | Set proxy count; trust only known proxies |
| Cursor repeats/skips rows | Non-unique ordering | Add a unique tiebreaker |
| Huge page response | No `max_page_size` | Cap page size |
| Filter typo returns everything | Unknown parameter ignored | Validate choices or reject unknown keys |
