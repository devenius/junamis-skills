# Failure modes: Django data layer

Each entry gives the symptom, the evidence to collect, the usual cause and a safe recovery.

## 1. N+1 that only appears at scale

- **Symptom:** a list page is fast with 20 rows and unusable with 20,000; the database shows hundreds of near-identical queries.
- **Evidence:** `CaptureQueriesContext`, `assertNumQueries`, toolbar SQL panel, repeated SQL with different primary keys.
- **Cause:** a relation accessed per object in a template, serializer, admin list or model property.
- **Recovery:** add `select_related` for forward relations and a bounded `Prefetch` for collections, then add a regression test with a realistic row count. Re-measure; do not trust the first query count if pagination changes it.

## 2. Unbounded prefetch

- **Symptom:** the N+1 is gone but memory and latency spike; one query returns a huge result.
- **Evidence:** query plan row estimates, memory profile, the prefetch SQL.
- **Cause:** `prefetch_related` over a reverse relation with no filter, limit or pagination.
- **Recovery:** filtered `Prefetch(queryset=...)`, `to_attr`, a separate paginated query, or a denormalized counter if the read is genuinely aggregate.

## 3. Lost update

- **Symptom:** a balance, counter or status silently reverts; no error is logged.
- **Evidence:** two-session concurrency test, audit log, before/after values.
- **Cause:** read-modify-write in Python without a lock or conditional update.
- **Recovery:** `select_for_update` inside `atomic` with a consistent lock order, or a conditional `update()`/`F()` expression. Add a `TransactionTestCase` that forces overlap and asserts the invariant.

## 4. Lock contention or deadlock

- **Symptom:** timeouts, pool exhaustion, "deadlock detected" in the database log.
- **Evidence:** `pg_locks`/`pg_stat_activity` or the engine equivalent, timeout stack traces.
- **Cause:** locks held across external calls, inconsistent lock order, one giant transaction, missing index on the locked predicate.
- **Recovery:** shorten the transaction, move side effects to `on_commit`, order locks deterministically, add a timeout, and retry only at the outer boundary.

## 5. Destructive migration during a rolling deploy

- **Symptom:** new code works, old workers crash on a dropped or renamed column; rollback cannot restore lost data.
- **Evidence:** `sqlmigrate` output, deploy order, migration graph, backup status.
- **Cause:** contract step deployed in the same release as the code that still reads the old shape.
- **Recovery:** expand/contract with dual write and dual read across at least one release; never drop before the old code is drained. If data is already lost, restore and replay rather than faking state.

## 6. Constraint added before the data is clean

- **Symptom:** migration fails partway with `IntegrityError`, or takes a long exclusive lock validating millions of rows.
- **Evidence:** the failing rows (`filter(~Q(...))`), migration SQL, lock waits.
- **Cause:** `AddConstraint` on a table with violating rows or during peak traffic.
- **Recovery:** backfill and verify first, add the constraint in a window, use `NOT VALID` plus a later validation on engines that support it, and drop the half-applied migration state only after inspecting `showmigrations`.

## 7. `--fake` divergence

- **Symptom:** Django thinks a migration ran but the table or column is missing (or vice versa).
- **Evidence:** `showmigrations`, `sqlmigrate`, actual schema introspection, the migration table rows.
- **Cause:** using `--fake` to bypass an error.
- **Recovery:** stop, compare recorded state with the real schema, write the missing operation or unapply with `migrate <app> <previous>` after a backup. Never continue deploying on a faked state.

## 8. Bulk operation surprises

- **Symptom:** signals did not fire, `full_clean` was skipped, primary keys are `None`, `auto_now` did not update.
- **Evidence:** the code path, a test that asserts the side effect, the database rows.
- **Cause:** `bulk_create`/`bulk_update`/`update()` bypass the model layer.
- **Recovery:** validate inputs explicitly, refresh objects from the database when PKs are needed, run side effects explicitly or in `on_commit`, and document the bypass.

## 9. Replica staleness

- **Symptom:** immediately after a write, a read returns the old row or 404.
- **Evidence:** router configuration, `_state.db` on objects, replication lag metric.
- **Cause:** read routed to a lagging replica.
- **Recovery:** route the read to the primary with `using()` or a router hint; keep transactions on one connection.

## 10. Raw SQL injection or state damage

- **Symptom:** untrusted input reaches SQL, or a `RunSQL` migration cannot be reversed.
- **Evidence:** the interpolation site, query parameters, migration file.
- **Cause:** f-strings/`%` into `extra()`, `raw()`, `RawSQL` or `RunSQL`.
- **Recovery:** parameterize, review with a second person, add a reverse `RunSQL` or an explicit irreversibility note, and require named approval before running against production.

## Reporting blocked work

If the database engine, versions, backup status or migration state cannot be established, say so and stop before changing schema or data. Report what was inspected, what was not run, and the exact evidence needed to continue.
