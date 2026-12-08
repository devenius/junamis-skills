# Models and migrations

This is an overview for the family entry point. Deep model design, query tuning, transactions and migration mechanics belong to `django-data`, with `postgresql*` and `database*` for engine-level concerns.

## Model and QuerySet basics

- A model class maps to a table; fields map to columns; `Meta` holds ordering, constraints, indexes and table options.
- A manager (usually `objects`) returns QuerySets. Custom managers and `QuerySet.as_manager()` keep query logic in one place.
- QuerySets are lazy: they are evaluated on iteration, slicing, `len()`, `bool()`, or explicit `list()`. Building a queryset does not hit the database.
- `select_related` joins single-valued relations (foreign key, one-to-one) in the same query.
- `prefetch_related` issues one query per relation and joins in Python; use `Prefetch()` for a filtered or ordered child queryset.
- `only()`/`defer()` reduce columns but can cause extra queries when a deferred field is later accessed.

## Query-count discipline

```python
from django.test.utils import CaptureQueriesContext
from django.db import connection

with CaptureQueriesContext(connection) as ctx:
    rows = list(Order.objects.select_related("customer").prefetch_related("lines"))
assert len(ctx.captured_queries) <= 3
```

Measure with a realistic number of rows. A fixture of three rows hides N+1 behavior that a page of 100 exposes. `assertNumQueries` (Django test case) and `django_assert_num_queries` (pytest-django) make this a regression test.

Django 6.1 adds field fetch modes: `QuerySet.fetch_mode(models.FETCH_PEERS)` fetches a missing field for all instances from the same queryset, `FETCH_RAISE` raises `FieldFetchBlocked` instead of querying. Verify the installed version before using them.

## Migrations

```bash
python manage.py makemigrations --check --dry-run   # CI: fail on missing migrations
python manage.py showmigrations
python manage.py sqlmigrate <app> <number>          # review generated SQL
python manage.py migrate
python manage.py migrate <app> <number>             # target a state, including backwards
```

Rules:

- Migrations are code: review, name and commit them with the model change.
- Never edit a migration that has been applied in a shared environment; add a new one.
- Separate schema migrations from data migrations. Data migrations run in a transaction where the backend supports it and must be idempotent enough for a re-run after a failure.
- Use `RunPython` with both forward and reverse functions (or an explicit `migrations.RunPython.noop` when reverse is genuinely impossible) and document why.
- For large or hot tables, plan expand/contract: add nullable columns and new tables, backfill in batches, switch reads/writes, then remove the old shape in a later release.
- Check for locks and rewrites with `sqlmigrate` and the database's own plan; a migration that passes in development can still lock production.
- Squash only when the team agrees; squashed migrations must be consistent across environments.

## Transactions

`transaction.atomic()` wraps a block in a transaction; nesting creates savepoints. `select_for_update()` locks rows and must run inside a transaction. `transaction.on_commit()` defers side effects (email, task enqueue) until commit, which avoids acting on rolled-back data. As of Django 6.1, transactions do not work in async mode: keep the unit synchronous and bridge with `sync_to_async()`.

## Handoff boundary

Keep the family entry for integration work. Hand off to `django-data` when the task is:

- a model or field redesign, index/constraint choice, or migration plan;
- query optimization, N+1 elimination or explain-plan analysis;
- transaction isolation, locking or data-integrity design;
- multi-database routing.

Hand off to `postgresql*` or `database*` when the answer depends on the engine: index types, vacuum, connection pooling, replication or SQL plan reading.

## Failure modes

| Failure | Detection | Recovery |
|---|---|---|
| Missing migration | `makemigrations --check` fails; a field exists in code but not in the database | Generate, review and commit the migration before deploying |
| Destructive migration | `sqlmigrate` shows `DROP COLUMN`/type change; backup absent | Expand/contract, backup, rehearse on a copy |
| N+1 query | Query count grows with rows | `select_related`/`prefetch_related`, then assert the count |
| Unbounded queryset | A list view loads the whole table | Paginate and add a stable ordering |
| Data migration not reversible | Reverse function missing or wrong | Write the reverse or document the one-way decision |
| Lock contention | Migration blocks writes; timeouts | Batch the backfill, set lock timeouts, run off-peak |
| Deferred field reload | `only()` causes extra queries | Fetch the fields the code uses or drop `only()` |

For anything beyond this overview, load `django-data`.
