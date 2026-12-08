# Failure modes

## When to load this reference

Load when a schema is suspected of drift, orphan rows, duplicate active records, cascade surprises, or when a proposed model change could lose data. Load it during review, not after a destructive statement has run.

## Model defects and their signatures

| Defect | Signature | First check |
|---|---|---|
| Check-then-insert race | Duplicate rows appear only under concurrency | Is there a database constraint, or only an application check? |
| Tenant key omitted | Same email or reference exists in two tenants; cross-tenant reads | Every unique constraint and foreign key that should include `tenant_id`. |
| Blanket cascade | Rows disappear after a parent delete | The declared `ON DELETE` action and the dependent history. |
| Unowned denormalization | Totals, counts or statuses drift over time | Who writes the value, and is there a reconciliation query? |
| Nullable state machine | Impossible combinations appear in reports | Which columns are null together and whether a check allows it. |
| Lossy type | Rounded money, shifted instants, case-collapsed keys | Column type, precision, collation and session time zone. |
| Soft delete versus uniqueness | Recreating a deleted record fails | Is the unique index partial over live rows? |
| Polymorphic reference | Child points at a missing or wrong-type parent | Can a foreign key express the target at all? |
| Over-normalization | One screen needs many joins and is slow | Measured query and row counts, not style preference. |

## Duplicate active records

Symptom: two active memberships, subscriptions or price rows for one owner.

Cause: uniqueness enforced only in application code, or a unique index that includes a status that changes after insert.

Recovery:

1. Identify duplicates with a grouped query and keep the authoritative row by an agreed rule (earliest, latest, highest privilege).
2. Close or soft-delete the others; do not delete financial or audit rows.
3. Add the partial unique index over the live predicate.
4. Update the write path to translate the unique violation into a domain conflict and retry or report.

Test with two concurrent sessions. A single-threaded test cannot prove the constraint is the thing preventing the duplicate.

## Orphan rows

Symptom: child rows whose parent no longer exists, or a cross-tenant reference.

Cause: foreign keys absent, disabled per connection, dropped during a rebuild, or written by a path that bypasses the ORM's constraint awareness.

Recovery:

1. Count orphans and cross-tenant references read-only.
2. Decide per row: reattach, archive with attribution, or delete with approval.
3. Add or re-enable the foreign key, including the tenant column in the key when needed.
4. Validate the constraint after the data satisfies it.
5. Audit every writer, including imports and background jobs.

On SQLite, check `PRAGMA foreign_keys` on each connection; a reporting tool that opens the file without it can still create orphans. On MySQL, confirm the table actually uses InnoDB.

## Cascade surprises

Symptom: deleting a tenant, workspace or user removes financial, audit or legal records.

Cause: `ON DELETE CASCADE` chosen for cleanup convenience.

Recovery:

- Stop the delete path. Confirm whether a backup exists and whether the loss is acceptable.
- Replace cascade with restrict or soft delete for regulated and financial data.
- For genuinely owned child rows (line items of an order), cascade may be correct; state the ownership rule.
- Require explicit approval and a backup before any destructive cleanup script.

Never add a blanket cascade "so cleanup is easy". Deletion policy is a business decision, not a schema convenience.

## Denormalized drift

Symptom: `orders.total` differs from the sum of line items; a count is negative or stale.

Cause: more than one writer, a missed update path, or a refresh job that silently fails.

Recovery:

1. Quantify drift read-only with a parity query.
2. Choose one writer and one refresh mechanism.
3. Repair rows in bounded batches with a recorded checkpoint.
4. Add a reconciliation query and an alert with an owner.
5. If no writer can be made authoritative, derive the value at read time.

Do not add a trigger that recomputes a total on every child write without measuring the lock and write cost; `database-performance` owns that measurement.

## Type and time-zone defects

Symptom: money off by cents, events an hour off, duplicate emails differing only by case.

Cause: floating-point money, timestamp without a zone policy, case-sensitive or case-insensitive collation chosen by accident.

Recovery:

- Money: migrate to exact numeric or integer minor units; reconcile totals after conversion.
- Time: choose a storage policy (UTC instants), convert display at the edge, and test across a DST boundary.
- Text keys: decide case sensitivity explicitly; add a functional or collation-specific unique index.
- Any retype is a breaking migration: use expand/contract, not an in-place change on live data.

## Application-only invariants

Some rules genuinely cannot be enforced declaratively: external facts, cross-service state, policies that depend on time or actor. Record them as accepted risks with:

- the exact race or failure that can occur;
- the detection query or alert;
- the manual or compensating action;
- the owner.

An application check is not a constraint. Under concurrency, two requests can both pass it; the database must still decide the winner when the rule matters.

## Destructive-change stop list

Stop and require a backup plus explicit approval before:

- dropping a table or column;
- narrowing a type or changing collation;
- adding `NOT NULL` to populated data without a backfill;
- adding a unique constraint over data that may contain duplicates;
- rebuilding a table or running a long lock on a live system;
- disabling foreign keys or triggers for a bulk load.

Present the exact statement, the lock profile, the estimated duration if measured, and the rollback. If duration is not measured, say so.

## Recovery order

1. Stop the unsafe writer or statement.
2. Preserve the failing row, DDL and error message.
3. Determine whether the defect is model, constraint, data or write-path.
4. Fix the smallest layer that restores the invariant.
5. Re-run the adversarial fixture and the drift query.
6. Record the residual risk and the owner.

## Sources

- PostgreSQL 19, *Constraints*, accessed 2026-12-08: https://www.postgresql.org/docs/current/ddl-constraints.html
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Foreign Key Support* (updated 2026-12-05), accessed 2026-12-08: https://sqlite.org/foreignkeys.html
- MongoDB, *Schema Validation*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/schema-validation/
