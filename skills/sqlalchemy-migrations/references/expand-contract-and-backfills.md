# Expand-contract and backfills

## When to load this reference

Load when a schema change must be compatible with a rolling deploy, when a required column or rename is planned, when data must move in batches, or when the migration ordering versus the application rollout is being decided.

## Why expand-contract

A single destructive revision assumes the application stops during the change. A rolling deploy has old and new code running at the same time, so the schema must support both for a window:

1. Expand: add the new structure without breaking old code.
2. Migrate: dual write and backfill.
3. Switch: deploy code that uses the new structure.
4. Contract: remove the old structure after no live version needs it.

## Worked sequence: required column on a large table

```python
# Revision 1 (expand): nullable column + index, no rewrite of existing rows
op.add_column("orders", sa.Column("tenant_id", sa.Integer(), nullable=True))
op.create_index("ix_orders_tenant_id", "orders", ["tenant_id"])
```

Application: write `tenant_id` for new rows and update it on changed rows.

```python
# Backfill job (not the DDL revision): batched by primary key, idempotent
while True:
    rows = session.execute(
        select(Order.id).where(Order.tenant_id.is_(None)).order_by(Order.id).limit(1000)
    ).scalars().all()
    if not rows:
        break
    session.execute(
        update(Order).where(Order.id.in_(rows)).values(tenant_id=tenant_for(rows))
    )
    session.commit()
```

```python
# Revision 2 (enforce): only after the backfill is complete and validated
op.alter_column("orders", "tenant_id", nullable=False)
```

```python
# Revision 3 (contract, a later release): drop the old column/index
op.drop_index("ix_orders_tenant_id", table_name="orders")
```

- If the backfill cannot be a single UPDATE, do it in batches with a progress marker and a throttle.
- On PostgreSQL, `NOT VALID` + `VALIDATE CONSTRAINT` reduces the lock for a check constraint; a `NOT NULL` add still needs care on older versions.
- Test old and new application versions against the intermediate schema.
- The `downgrade` of the contract revision cannot restore dropped data.

## Worked sequence: rename

1. Add the new column (nullable) and backfill from the old one.
2. Dual write both columns; switch reads to the new column.
3. Enforce the new column.
4. Stop writing the old column and drop it in a later release.

Do not accept autogenerate's drop+add for a rename. Use `op.alter_column("t", "old", new_column_name="new")` only when the deploy can tolerate the instantaneous rename and every running version uses the new name.

## Worked sequence: type change

- Widening (for example `VARCHAR(50)` to `VARCHAR(100)`) may be metadata-only on one engine and a rewrite on another. Measure.
- Narrowing or changing family (string to integer) needs a new column, a converting backfill, validation, a read switch, and a drop.
- Add a check or validation query before enforcing; bad rows abort the constraint.

## Backfill design

| Property | Requirement |
|---|---|
| Idempotent | Re-running does not double-apply. |
| Resumable | Progress is recorded or derivable from the data. |
| Batched | Bounded transaction and lock time. |
| Observable | Rows/second, lag, errors, remaining count. |
| Throttled | Can pause without leaving a half-written batch. |
| Verified | Counts and a sample before enforcing constraints. |

- Choose a stable, indexed key for batching; avoid `OFFSET` over a changing table.
- Commit per batch; do not hold one transaction for the whole table.
- Watch replication lag and lock waits on replicas.
- Run backfills as a job, not inside the DDL revision, unless the table is small and the lock is acceptable.
- Make the transformation versioned: a later code change must not reinterpret already-migrated rows.

## Dialect notes

- **PostgreSQL**: transactional DDL, but locks block; concurrent indexes need autocommit. Long backfills generate WAL and bloat; vacuum interaction matters.
- **MySQL**: implicit commit per DDL; a failed revision may be partially applied. Online DDL availability depends on the operation and version. Backfills in the same transaction as DDL are risky.
- **SQLite**: batch mode rebuilds the table; foreign keys, indexes and data must be recreated correctly. Test on a copy with `PRAGMA foreign_keys` matching production.

## Deployment ordering

1. Apply the expand revision.
2. Deploy the dual-write application version.
3. Run the backfill job with monitoring.
4. Deploy the read-switch version.
5. Apply the enforce revision after validation.
6. Later, apply the contract revision.

Define who runs each step, the lock that prevents two migration jobs, and the abort criteria. CI should reject multiple Alembic heads and unexpected autogenerate diffs.

## Verification checklist

- Old and new app versions both work at each intermediate schema.
- Row counts and null counts match expectations after the backfill.
- Constraints validate on the full data set, not a sample.
- Lock duration and replication lag were measured on a production-like copy.
- Rollback or forward-fix is defined for every step, and the data-loss window is stated.
- Nothing is reported as executed unless it was.
