# Autogenerate limits

## When to load this reference

Load when reviewing a generated revision, deciding whether a diff is real, enabling comparison options, or reconciling metadata with a live schema.

## What autogenerate does

Alembic reflects the database, compares it with `target_metadata`, and renders candidate `op.*` calls. It is a diffing aid, not an authority. The output must be read as code.

## Detection matrix

| Change | Default behavior (Alembic 1.20.1) | Required action |
|---|---|---|
| Add/drop table | Detected. | Review drops; confirm the table is not merely unimported metadata. |
| Add/drop column | Detected. | Review type, nullability, default and index. |
| Column type | Compared unless `compare_type=False`. | Check affinity: `String(50)` to `String(100)`, `Numeric` precision, enum changes. |
| Server default | Only with `compare_server_default=True`. | Enable deliberately; expect dialect noise. |
| Nullable change | Detected in common cases. | Plan a backfill and lock-safe enforcement. |
| Column rename | Usually drop + add. | Replace with `alter_column(new_column_name=...)` or expand-contract. |
| Table rename | Usually create + drop. | Write manually or use a rename-aware hook. |
| Index | Reflected when representable. | Review expression/partial indexes; verify the name. |
| Unique/check/FK constraint | Often reflected, but not always by expression. | Compare to metadata and name them. |
| Sequence/identity | Dialect-dependent. | Review PostgreSQL identity/serial behavior explicitly. |
| Enum values | Dialect-specific and incomplete. | Write manually and check MySQL/PostgreSQL differences. |
| Computed columns | Incomplete. | Write manually. |
| Schema/search-path change | Can appear as wholesale drop/create. | Set `include_schemas` and an explicit search path. |
| Data transformation | Never detected. | Separate data revision or batched job. |

## Hooks

- `include_object(object, name, type_, reflected, compare_to)`: exclude tables/indexes, or limit a schema. Document why.
- `include_name(name, type_, parent_names)`: filter reflected names before comparison.
- `render_item(type_, obj, autogen_context)`: customize how a type or object is rendered; needed for custom `TypeDecorator`s and import paths.
- `process_revision_directives(context, revision, directives)`: post-process or suppress generated operations; powerful and easy to misuse.
- `compare_type` / `compare_server_default` accept callables for custom comparison.

Any hook that hides a difference must be matched by a documented reason; otherwise drift becomes invisible.

## Reviewing a revision

```python
"""add tenant_id

Revision ID: 1a2b3c
Revises: 9f8e7d
"""
from alembic import op
import sqlalchemy as sa

def upgrade() -> None:
    op.add_column("orders", sa.Column("tenant_id", sa.Integer(), nullable=True))
    op.create_index("ix_orders_tenant_id", "orders", ["tenant_id"])

def downgrade() -> None:
    op.drop_index("ix_orders_tenant_id", table_name="orders")
    op.drop_column("orders", "tenant_id")
```

Check:

1. The revision and parent IDs are what you expect.
2. Every operation is intentional; no surprise drop.
3. Types, nullability and defaults match the mapping and the production schema.
4. Index/constraint names are stable.
5. `downgrade` is correct and non-destructive, or explicitly marked unsafe.
6. The SQL for the target dialect is acceptable (`alembic upgrade <from>:<to> --sql`).

## Offline SQL

```bash
alembic upgrade 9f8e7d:1a2b3c --sql > migration.sql
alembic downgrade 1a2b3c:9f8e7d --sql > rollback.sql
```

- Offline mode renders literal values and cannot reflect the live database; it is only as correct as the revision.
- Read the SQL for locks and rewrites. A `VARCHAR` widening may be cheap on one engine and a table rewrite on another.
- Some operations emit multiple statements or need autocommit; the offline script may not represent transaction boundaries faithfully.

## Drift reconciliation

Symptoms: `alembic check` reports operations, `current` is behind the schema, or a fresh database differs from production.

1. Capture the live schema (dump or information_schema/catalog query).
2. Compare with metadata and with the revision history.
3. Decide which is authoritative: the mapping, the database, or a deliberate manual change.
4. If the database has changes not in history, write a revision that represents them (or intentionally stamp if the schema already matches a known revision).
5. Never delete or edit applied revisions to make the diff disappear.

## Verification

- Apply to an empty database and to a production-like copy.
- Confirm `alembic check` is clean afterward.
- Confirm the downgrade, if claimed safe, restores the prior schema on the copy.
- Confirm data survives every operation that is supposed to preserve it.
