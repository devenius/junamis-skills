---
name: django-data
description: "Use for Django's database layer: model and constraint design, QuerySet evaluation and N+1 diagnosis, select_related/prefetch_related, annotations and subqueries, transaction boundaries and row locking, safe and reversible migrations, index strategy, bulk operations, raw-SQL boundaries and multi-database routing. Activate when the symptom is data correctness, query count, migration risk or concurrency rather than HTTP, auth, project layout or deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: django
  category: backend
  kind: capability
---

# Django data layer

## Purpose and activation

Django's ORM is a system with observable SQL, not an abstraction to trust blindly. This skill owns the data layer of a Django project: model shape, constraints and indexes, how and when a `QuerySet` executes, how related objects load, where transactions begin and end, and how schema changes reach a live database without losing data or taking it down.

The outcome is correct data under concurrency, a migration path that can run against live traffic, and query counts and latency that were measured before and after the change.

Activate when:

- a page, serializer, template, admin view or management command issues far more queries than it should;
- a model needs a new field, constraint, index, `on_delete` policy or relation;
- a migration must add, backfill, rename, split or drop something on a table that is already large or in use;
- two requests or workers update the same rows and one update disappears, deadlocks, or waits too long;
- a report needs annotation, aggregation, subquery, `Exists` or window functions instead of Python-side joins;
- bulk import, batch update or raw SQL is being considered, or multiple databases and read replicas are configured.

Version anchor, verified 2026-12-08: Django 6.1.4 is the latest release and 5.2 LTS (5.2.20) is still supported. Django 6.1 supports Python 3.12–3.15; Django 5.2 supports Python 3.10–3.14. These are orientation points, not the project's versions: discover the installed pair before relying on a feature.

## When not to use

- **Serializers, views, DRF, pagination, HTTP status or OpenAPI**: use `django-api`. Come back only if the endpoint exposes an N+1 or a transaction boundary.
- **Project layout, app boundaries or settings composition**: use `django-architecture`.
- **Authentication, sessions, permissions, CSRF or admin exposure**: use `django-security`, with `authentication-authorization` or `authentication-sessions` for protocol design.
- **Serving, static files, workers, containers or release sequencing**: use `django-deployment`.
- **Broad Django work where the data layer is not yet identified**: start with `django`.
- **Engine-specific tuning, backup/restore or replication topology**: use `database`, `postgresql` or `devops`; this skill owns how Django emits and sequences the work, not how the engine is administered.
- **Transaction theory across frameworks**: use `database-transactions`; this skill owns the Django-specific mechanics.
- **Python packaging, typing or language mechanics**: use `python` (planned) and record the gap rather than inventing guidance.

## Project discovery

Record evidence before changing anything. Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Versions | `python -V`; `python -m django --version`; database server and driver versions (`psycopg`, `mysqlclient`, `oracledb`, `sqlite3`) |
| Connections | `DATABASES` entries, engine, `NAME`/`HOST`, `CONN_MAX_AGE`, `CONN_HEALTH_CHECKS`, `OPTIONS`, routers, replicas, pooling |
| Apps and models | `INSTALLED_APPS`, model modules, `Meta` options, managers, inherited abstract bases, `default_related_name`, custom fields |
| Migrations | `python manage.py showmigrations`, `makemigrations --check --dry-run`, the latest migration names, squashed migrations, `RunPython`/`RunSQL` usage |
| Query path | The view, serializer, template or command that is slow, plus the queryset it builds |
| Existing evidence | Slow-query log, APM spans, `assertNumQueries` tests, `EXPLAIN` output, production row counts |
| Constraints | `Meta.constraints`, `unique_together`, `db_index`, partial indexes, database-level checks, foreign keys and their `on_delete` |
| Acceptance | One observable check: a query count, a latency budget, a concurrency test, a migration that applies and reverses |

Read-only discovery:

```bash
python -V
python -m django --version
python manage.py showmigrations
python manage.py makemigrations --check --dry-run
python manage.py sqlmigrate <app> <migration>
```

If the database engine, the failing queryset or the migration state cannot be established, stop and report the missing evidence instead of guessing.

## Workflow

1. **State the outcome.** Which operation must be correct or fast, and how success will be observed (query count, latency, invariant, migration result).
2. **Discover.** Complete the table above and record exact versions. Never assume a backend supports `select_for_update`, partial indexes, concurrent index creation or `EXPLAIN ANALYZE` without checking.
3. **Reproduce with evidence.** Capture the actual SQL and the query count for the failing path using `assertNumQueries`, `CaptureQueriesContext`, `connection.queries` under `DEBUG`, the debug toolbar, or `QuerySet.explain()`. Save the baseline.
4. **Classify the problem.** Distinguish N+1, missing or unused index, bad join, over-fetching, lock contention, transaction length, bulk-write shape or migration design. Do not optimize before classifying.
5. **Change the smallest layer.** Prefer queryset changes, then indexes and constraints, then schema. Keep business logic out of migrations and do not rewrite unrelated models.
6. **Design migration safety.** For schema changes, write expand → backfill → contract steps with batch sizes, lock behaviour, deploy order and a reverse or forward-fix path. Test on a production-sized copy where possible.
7. **Verify.** Re-measure the query count and timing, run the concurrency test for locking changes, run `makemigrations --check --dry-run`, apply to a fresh database, and exercise rollback or the documented forward fix.
8. **Report.** State baseline versus measured result, the exact queries and indexes involved, migration risk, what was not tested at scale, and the remaining operational constraint.

## Correctness, security, performance and operations

**QuerySet evaluation.** A `QuerySet` is lazy and caches after evaluation. `len(qs)`, `bool(qs)`, iteration, slicing with a step and pickling evaluate it; `exists()` and `count()` issue their own queries instead of using the cache. A queryset held across a long loop can serve stale rows; re-query when freshness matters. `iterator(chunk_size=...)` avoids holding the full result in memory but is not compatible with prefetching on every version, so check the installed one.

**N+1 and relation loading.** `select_related` joins forward foreign keys and one-to-one relations; `prefetch_related` runs separate queries for many-to-many, reverse and generic relations. Every relation touched in a loop, template, serializer `source=` or admin `list_display` is a candidate. Use `Prefetch("lines", queryset=Line.objects.filter(...), to_attr="open_lines")` to bound what is loaded. An unbounded prefetch can be worse than the N+1 it replaced. Measure the query count, not just the wall time, with realistic row counts.

**Indexes and constraints.** Database constraints are the last line of defence, not a substitute for validation. Prefer `Meta.constraints` (`UniqueConstraint`, `CheckConstraint`) plus `Meta.indexes` over scattering `db_index=True`. A partial index helps when queries always filter on the same predicate. Put the constraint in the database, surface the resulting `IntegrityError` or `ValidationError` deliberately, and call `full_clean(validate_constraints=True)` where the caller needs field errors. On Django 5.1+ the check constraint keyword is `condition=`; older code uses `check=`.

**Transactions and locking.** Wrap multi-row invariants in `transaction.atomic`, keep the block short, and never hold it across a network call. Use `transaction.on_commit` for side effects that must not run on rollback. `select_for_update()` requires an open transaction and backend support; define a consistent lock order, set timeouts, and remember that a lock does not prevent a plain read-modify-write elsewhere from racing unless that path also locks or uses a conditional `update()` or `F()` expression. Handle `IntegrityError` by rolling back to a savepoint if the block must continue.

**Migrations.** Review every generated operation. Adding a nullable column is cheap on most engines; adding a non-null column with a default, altering a field, or building an index can lock or rewrite. Use `SeparateDatabaseAndState`, `RunSQL`, and backend-specific concurrent index operations when the engine provides them. Data migrations need a reverse function or an explicit explanation of why they are irreversible. Squash only after the history is clean and the replacement is reviewed.

**Bulk and multi-database.** `bulk_create` and `bulk_update` bypass `save()` and signals; `ignore_conflicts=True` does not populate primary keys on every backend, and `update_conflicts` support is backend-dependent. Batch by memory and lock duration. With replicas, route reads explicitly with `using()` or routers, expect replication lag, and keep write-then-read and every transaction that must see its own writes on the primary.

**Version-dependent advice.** Django 6.1 added model field fetch modes (`fetch_mode()`, `FETCH_ONE`/`FETCH_PEERS`/`FETCH_RAISE`) and database-level `ForeignKey.on_delete` options (`DB_CASCADE`, `DB_SET_NULL`, `DB_SET_DEFAULT`), which do not fire `pre_delete`/`post_delete` signals. Django 5.2 LTS does not have them. Confirm each behaviour against the installed version.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| N+1 hidden by small fixtures | Query count grows with row count; serializer or template touches a relation per object | Add explicit eager loading and an `assertNumQueries` regression test with realistic rows |
| Unbounded prefetch | Memory and query time jump; plan loads an entire reverse set | Filtered `Prefetch`, pagination, `to_attr`, or a separate bounded query |
| Lost update | Two sessions read the same row and the second write silently wins | `select_for_update` with consistent ordering, or a conditional `update()`/`F()` expression; prove with a two-session test |
| Lock held too long | Pool exhaustion, lock waits, deadlock or timeout errors | Shorten the transaction, remove external calls from it, order locks, set timeouts |
| Destructive migration | Old code breaks during a rolling deploy; rollback traps data | Expand/contract, dual write/read, tested reverse or forward fix, verified backup |
| Constraint added before backfill | `IntegrityError` mid-migration or a long validation lock | Backfill in batches first, then add/validate the constraint during a known window |
| Mismatched bulk semantics | Signals, `full_clean` or PKs do not behave as in `save()` | Document the bypass, validate inputs explicitly, and refresh objects if PKs are needed |
| Replica read-after-write | Stale object immediately after creation | Route that read to the primary with `using()` or a router |
| Raw SQL injection | String interpolation into `extra()`, `raw()`, `RawSQL` or `RunSQL` | Use parameters; treat raw SQL as requiring review, a rollback statement and named approval |

**Safety boundaries.** Never run backfills or `migrate` against production without a reviewed plan, a verified backup/restore check and an explicit window. Do not use production data in local tests. Treat `RunSQL`, `--fake`, `--fake-initial` and `--prune` as requiring named approval and an explanation of the resulting migration state. Stop if the database owner, backup status or rollback path is unknown.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
python manage.py makemigrations --check --dry-run
python manage.py migrate --plan
python manage.py sqlmigrate <app> <migration>
python manage.py test <app>.tests.test_<area>
```

Task-specific evidence:

- an `assertNumQueries(n)` test or a captured before/after count for the changed path;
- `QuerySet.explain(analyze=True)` (where the backend supports it) showing the plan uses the intended index;
- a two-session concurrency test for locking or atomic-update changes;
- applying the migration to a fresh database and exercising the reverse or documented forward fix;
- a rollback note naming what is irreversible and why.

Complete when:

- Django, Python, database and driver versions are recorded;
- the failing path is reproduced with its SQL and query count;
- the change is confined to the data layer, or the handoff to another skill is named;
- migration operations, lock behaviour, deploy order and rollback are explicit;
- measured evidence is reported, and anything not tested at scale is listed as residual risk.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `django` — family entry for broad Django work and for routing when the concern is not yet clear.
- `django-api` — serializers, views, DRF, pagination and schema; load it when the data defect is exposed by an endpoint contract.
- `django-architecture` — app layout and settings composition; load it when the data question is really project structure.
- `django-security` — permissions, sessions and admin exposure; load it when row access depends on authorization.
- `django-deployment` — migrations at release time, serving and workers; load it when the migration must be sequenced into a deploy.
- `database`, `database-transactions`, `database-migrations`, `postgresql` — engine semantics, isolation theory, migration mechanics and PostgreSQL specifics this skill applies through Django.
- `testing`, `backend-testing` — test strategy and harness design for the concurrency and query-count tests.
- `python` (planned) — language and packaging; record the gap if it is needed.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to Django data-layer work, so this skill relies on official Django and database documentation plus the first-party skills above. Nothing is installed, copied or bundled.

## Sources

- Django 6.1.4 download page and support table. https://www.djangoproject.com/download/ — accessed 2026-12-08.
- Django FAQ, *What Python version can I use with Django?* (6.1: 3.12–3.15; 5.2: 3.10–3.14). https://docs.djangoproject.com/en/6.1/faq/install/ — accessed 2026-12-08.
- Django 6.1 release notes (fetch modes, database-level `on_delete`, PostgreSQL 15+/MySQL 8.4+/MariaDB 10.11+ support). https://docs.djangoproject.com/en/6.1/releases/6.1/ — accessed 2026-12-08.
- Django, *Making queries* and *Database access optimization*. https://docs.djangoproject.com/en/6.1/topics/db/queries/ and https://docs.djangoproject.com/en/6.1/topics/db/optimization/ — accessed 2026-12-08.
- Django, *Database transactions* (`atomic`, `on_commit`, `select_for_update`). https://docs.djangoproject.com/en/6.1/topics/db/transactions/ — accessed 2026-12-08.
- Django, *Migrations* and *Constraints reference*. https://docs.djangoproject.com/en/6.1/topics/migrations/ and https://docs.djangoproject.com/en/6.1/ref/models/constraints/ — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Models and migrations](references/models-and-migrations.md) | Designing fields, constraints and indexes, or planning expand/backfill/contract, data migrations, squashing and multi-database routing |
| [QuerySets and performance](references/querysets-and-performance.md) | Diagnosing N+1, choosing `select_related`/`prefetch_related`, writing annotations and subqueries, or measuring with `explain` and query counts |
| [Transactions and concurrency](references/transactions-and-concurrency.md) | Choosing an atomic boundary, `on_commit`, row locks, isolation implications or a concurrency test |
| [Failure modes](references/failure-modes.md) | A data symptom needs a cause, a detection command and a safe recovery path |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim, or recording review evidence |
