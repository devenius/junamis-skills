# QuerySets, relations and performance measurement

Load this when the symptom is query count, latency, memory or an unexplained join.

## Evaluation points

A `QuerySet` is lazy. The database is hit when you:

- iterate it (including a `for` loop or a template loop);
- call `len()` or `list()`;
- test it in a boolean context (`if qs:`);
- slice it with a step (`qs[::2]`);
- pickle it;
- call methods that return rows (`get`, `first`, `last`, `latest`, `exists`, `count`, `aggregate`, `update`, `delete`).

After evaluation the result is cached on that queryset object. `exists()` and `count()` do not populate the cache. Reusing a sliced queryset can issue a different query than reusing the full one. If rows may have changed, evaluate a fresh queryset.

## Diagnosing N+1

The usual sources are:

- a template looping `orders` and reading `order.customer.name`;
- a DRF serializer with nested `source=` or `SerializerMethodField` touching relations;
- admin `list_display` with callables that query;
- property methods on models that query per instance;
- a loop calling `get()` or `filter().first()` for each item.

Measure first:

```python
from django.test.utils import CaptureQueriesContext
from django.db import connection

with CaptureQueriesContext(connection) as ctx:
    list(Order.objects.all())
for q in ctx.captured_queries:
    print(q["sql"], q["time"])
```

In tests, prefer the built-in assertion:

```python
with self.assertNumQueries(3):
    response = self.client.get("/orders/")
```

Set the assertion from a real measured baseline, and add rows to the fixture so an N+1 cannot hide behind a tiny dataset.

## select_related versus prefetch_related

| Tool | Works for | Query shape | Watch |
|---|---|---|---|
| `select_related("customer")` | Forward FK and one-to-one | One join | Row multiplication across multi-valued joins; deep chains widen rows |
| `prefetch_related("lines")` | Many-to-many, reverse FK, generic relations | One extra query per relation | Loads the whole set unless filtered; nested prefetch multiplies queries |
| `Prefetch("lines", queryset=..., to_attr="open_lines")` | A filtered or ordered subset | One extra query | `to_attr` returns a list, not a manager |
| `select_related` after a many join | Mixed | One big result | Duplicated parent columns; pagination counts can be wrong without `distinct()` |

```python
orders = (
    Order.objects.filter(status="open")
    .select_related("customer", "billing_address")
    .prefetch_related(
        Prefetch(
            "lines",
            queryset=Line.objects.select_related("product").order_by("pk"),
            to_attr="ordered_lines",
        )
    )
)
```

A prefetch cannot be combined with `iterator()` in every version; check the installed docs. For a very large reverse set, paginate or query the children separately rather than prefetching them all.

## Projection and aggregation

- `values()` / `values_list()` return mappings or tuples instead of model instances; use them for reports and exports.
- `only()` / `defer()` delay fields, but touching a deferred field triggers a query per instance. They are a memory trade-off, not a free win.
- `annotate(Count("lines", filter=Q(lines__status="open")))` counts with a conditional aggregate; combining multiple multi-valued aggregates in one query can multiply rows, so split or use `distinct=True` deliberately.
- `F()` updates in the database without a read-modify-write race: `Account.objects.filter(pk=pk).update(balance=F("balance") - amount)`.
- `Subquery` and `Exists` keep work in the database; a correlated subquery can still be expensive per row. Compare `explain(analyze=True)` before and after.
- `Case`/`When` and window functions (`RowNumber`, `Rank`, `Sum` over `partition_by`) replace Python grouping but are backend-sensitive.

## Measurement toolkit

| Tool | Use | Limits |
|---|---|---|
| `assertNumQueries` / `CaptureQueriesContext` | Deterministic regression test | Counts queries, not their cost |
| `connection.queries` | Interactive inspection | Only populated when `DEBUG=True`; do not rely on it in production |
| `QuerySet.explain()` | Plan for one query | `analyze=True` runs the query; `buffers=True` and plan detail are backend-specific |
| `django-debug-toolbar` | Per-request SQL, duplicates, timing | Development only; adds overhead |
| Database slow-query log / `pg_stat_statements` | Production truth | Needs access and a representative window |
| APM spans | Where time goes across the request | Sampling and instrumentation gaps |

Fix the query the plan actually shows. Adding an index for a predicate the query does not use, or caching a slow page before understanding its query count, hides the problem rather than solving it.

## Bulk operations

```python
Line.objects.bulk_create(lines, batch_size=1000, ignore_conflicts=False)
Line.objects.bulk_update(lines, ["quantity", "price"], batch_size=1000)
Order.objects.filter(status="stale").update(status="archived")
```

- `bulk_create` bypasses `save()`, `pre_save`/`post_save`, and `full_clean()`; validate explicitly.
- `ignore_conflicts=True` does not set primary keys on backends such as PostgreSQL; `update_conflicts=True` exists only on backends with `supports_update_conflicts`.
- `bulk_update` writes only the named fields and also bypasses signals.
- `update()` bypasses `save()` and signals, does not update `auto_now` fields automatically, and cannot traverse relations.
- Batch size balances memory against round-trips and lock duration. Wrap in a transaction only when the whole batch must be atomic; otherwise a failed batch should be resumable.
