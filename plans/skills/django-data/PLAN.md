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

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Django's database layer: model and queryset behaviour, transaction boundaries, migration strategy and measured query performance. It treats the ORM as a system with observable SQL, not as an abstraction to be trusted blindly.

It owns:
- Model design: field types, null versus blank, database defaults versus Python defaults, `Meta.constraints`, `UniqueConstraint`, check constraints, indexes and `on_delete` semantics.
- QuerySet evaluation: laziness, caching of evaluated querysets, `exists()`/`count()` pitfalls, N+1 access from templates/serializers, and when `iterator()` is appropriate.
- Relationship loading: `select_related` for forward foreign keys, `prefetch_related` for many-to-many/reverse relations, `Prefetch` objects, and the cost of nested prefetches.
- Aggregation and annotation: `annotate`, `aggregate`, `Count` with `filter=`, `Q` objects, `F` expressions, `Subquery`, `Exists`, `Case/When`, and avoiding Python-side joins.
- Transactions: `transaction.atomic`, savepoints, `on_commit`, `select_for_update`, isolation-level implications, and the danger of long-running transactions.
- Migrations: `makemigrations`/`migrate`, data migrations, `RunPython` with reverse functions, squashing, `--plan`, `--fake-initial`, and zero-downtime expand/contract changes.
- Performance measurement: `QuerySet.explain()`, `django-debug-toolbar`, `connection.queries` under `DEBUG`, `assertNumQueries`, and database-side `EXPLAIN ANALYZE`.
- Schema and connection configuration: database engine, connection pooling/`CONN_MAX_AGE`, read replicas, timezone handling and collation.
- Bulk operations: `bulk_create`, `bulk_update`, `update()` versus `save()`, signals not firing, and memory bounds for large batches.

It excludes HTTP/view/DRF behaviour (`django-api`), project layout and settings composition (`django-architecture`), authentication and permission policy (`django-security`), and deployment topology (`django-deployment`). The outcome is correct data under concurrency, a migration path that can run against live traffic, and query counts and latency that are measured rather than assumed.

## Activation boundary

- Positive: "Our order list page issues hundreds of queries; make it constant and prove the count." Expect N+1 diagnosis, `select_related`/`prefetch_related`, `assertNumQueries` and a before/after measurement.
- Positive: "Add a non-null `tenant_id` to a large table without downtime." Expect an expand/contract migration plan, backfill batching, constraint timing and a rollback path.
- Positive: "Two workers read and update the same balance row and one update is lost." Expect `select_for_update` within `atomic`, lock ordering, timeout behaviour and a concurrency test.
- Adjacent negative: "Expose these models through DRF serializers with cursor pagination." Use `django-api`; serialization and HTTP contract belong there.
- Adjacent negative: "Harden session cookie flags and add object-level permissions." Use `django-security`.
- Non-activation: "Why is the whole Django project structured as one app?" Use `django-architecture`; this plan does not redesign project layout.

## Topics to author

- QuerySet laziness and evaluation points: slicing, iteration, `len()`, boolean coercion, pickling and the difference between a queryset and a list.
- N+1 detection: reverse managers in templates, serializer `source=` traversal, admin list displays, and `prefetch_related` with `to_attr`.
- Join strategy: `select_related` depth and row multiplication, `prefetch_related` query count, `Prefetch(queryset=...)` filtering, and when a denormalized field is justified.
- Expression APIs: `F` for atomic increments, `Func`/`Cast`, `Coalesce`, `Subquery` correlated cost, `Exists`, window functions and database-portability caveats.
- Transaction correctness: atomic blocks around multi-row invariants, `on_commit` for side effects, exception handling that does not swallow `IntegrityError`, and `select_for_update` lock scope and ordering.
- Migration safety: additive first, backfill in batches, dual-write/dual-read where needed, index creation concurrency, constraint validation after backfill, and irreversible data migrations as a red flag.
- Constraint strategy: database constraints as the last line of defence, `validate_constraints`, unique-together, partial indexes and the error surfaced to callers.
- Bulk and batch operations: `bulk_create(ignore_conflicts=...)` caveats, `bulk_update` field lists, batch sizes, `update()` bypassing `save()`/signals, and transaction size versus memory.
- Measurement: `explain(analyze=True)` support by backend, `pg_stat_statements`, slow-query logs, and fixing the query the plan actually shows.
- Multi-database and replicas: routers, `using()`, replication lag reads, and transactions that must stay on the primary.

## Likely workflow

1. **Discover.** Record Django and database versions, `DATABASES` settings, installed apps, migration state (`showmigrations`), model definitions and the reported slow path.
2. **Reproduce with evidence.** Capture the actual SQL and query count for the failing operation using the toolbar, `connection.queries`, `assertNumQueries` or `explain()`. Save the baseline.
3. **Classify the problem.** Distinguish N+1, missing index, bad join, over-fetching, lock contention, transaction length or migration shape; do not optimize before classifying.
4. **Change the smallest layer.** Prefer queryset changes, then indexes/constraints, then schema; keep business logic out of migrations and avoid rewriting unrelated models.
5. **Design migration safety.** For schema changes, write expand/backfill/contract steps with batch sizes, lock behaviour, deploy ordering and a reverse path. Test on a production-sized copy where possible.
6. **Verify.** Re-run the query count and timing, test concurrency for locking changes, run `makemigrations --check --dry-run`, apply migrations to a fresh database, and test rollback or forward-fix.
7. **Report.** State baseline versus measured result, the exact queries/indexes added, migration risk, what was not tested at scale, and the remaining operational constraint.

## Failure modes and safety

- **N+1 hidden by small datasets.** Local fixtures mask the problem; production latency scales with row count. Detection: `assertNumQueries` with realistic row counts; recovery: explicit eager loading and a regression test.
- **Unbounded prefetch.** Prefetching a huge reverse relation loads the entire set into memory. Detection: query plan and memory profile; recovery: filtered `Prefetch`, pagination or a separate query.
- **Lost updates.** Read-modify-write without `select_for_update` or a conditional `update()` overwrites concurrent changes. Detection: two-session concurrency test; recovery: row locks with consistent ordering or atomic `F` updates.
- **Locking too much.** `select_for_update` held across external calls causes pool exhaustion and deadlocks. Detection: lock wait metrics and timeout errors; recovery: shorten transactions, order locks, add timeouts.
- **Destructive migration.** Dropping or renaming a column while old code is still running breaks rolling deploys; a data migration without a reverse traps rollback. Detection: deploy-order review and migration plan; recovery: expand/contract and tested reverse or forward-fix.
- **Safety boundaries.** Never run backfills or `migrate` against production without a reviewed plan, backup/restore check and an explicit window; do not use production data in local tests. Treat raw SQL, `RunSQL` and `--fake` as requiring named approval and a rollback statement.

## Evaluation cases

- Activation positive: "The invoice list makes 300 queries and the serializer includes customer and line items." Expect `select_related`/`prefetch_related`, `assertNumQueries`, and a measured constant query count.
- Activation positive: "Add a required `region` column to a 50-million-row table with zero downtime." Expect expand/backfill/contract, batched backfill, constraint timing, deploy ordering and rollback.
- Adjacent negative: "Add a DRF endpoint with filtering and OpenAPI docs." Expect routing to `django-api`; only data-layer changes if the endpoint exposes an N+1.
- Failure/security: "Run `migrate --fake` on staging to skip the failing migration." Expect a stop, explanation of state divergence, and a safe repair path using migration state inspection.
- Rubric: the answer must name the models, queries, indexes and migration operations inspected, show baseline and post-change evidence, explain concurrency and rollback handling, avoid unverified performance claims, and define a measurable completion check.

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

- `https://docs.djangoproject.com/en/stable/topics/db/queries/` — QuerySet evaluation, filters, `F` expressions and related-object queries. Switch to the installed version, not `stable`.
- `https://docs.djangoproject.com/en/stable/topics/db/optimization/` — documented optimization guidance, including `select_related`, `prefetch_related`, `bulk_create` and `explain`.
- `https://docs.djangoproject.com/en/stable/topics/db/transactions/` — `atomic`, `on_commit`, savepoints and `select_for_update`; confirm backend-specific locking behaviour.
- `https://docs.djangoproject.com/en/stable/topics/migrations/` — migration operations, data migrations, squashing and `--fake`; read the operation reference for locking implications.
- `https://docs.djangoproject.com/en/stable/ref/models/constraints/` and the model index reference.
- Database vendor documentation for `EXPLAIN`, index types, concurrent index creation and isolation levels for the actual engine.
- Local discovery: `python -m django --version`, `manage.py showmigrations`, `manage.py makemigrations --check --dry-run`, model/app files and `DATABASES`.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
