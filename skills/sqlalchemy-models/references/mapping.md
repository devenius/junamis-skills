# Mapping

## When to load this reference

Load when writing or reviewing declarative models: base and metadata, `Mapped`/`mapped_column`, column types, keys, constraints, indexes, naming conventions, mixins or `__table_args__`.

## Declarative base

```python
from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase

NAMING = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING)
```

- One base and one `MetaData` per schema. Multiple bases create multiple metadata collections that Alembic must be told about.
- The naming convention is a migration concern as much as a style choice: unnamed constraints cannot be altered or dropped reliably.
- `declarative_base()` is the 1.x form. It still works, but new code should use `DeclarativeBase` and a deliberate migration is needed for old code.

## `Mapped` and `mapped_column`

```python
class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True)
    display_name: Mapped[str | None] = mapped_column(String(200))
    is_active: Mapped[bool] = mapped_column(default=True, server_default="true")
```

- `Mapped[T]` sets the Python type and, by default, nullability. `Mapped[T | None]` maps nullable; an explicit `nullable=` overrides.
- `mapped_column` accepts `Column` arguments: `ForeignKey`, `index`, `unique`, `default`, `server_default`, `primary_key`, `comment`, dialect options.
- `default` is client-side and runs in Python on insert; `server_default` is DDL and applies to rows inserted outside the ORM. Use both when both paths write.
- `onupdate` and `server_onupdate` differ: the former is ORM-emitted, the latter is not automatically DDL on every dialect.
- `__table_args__` holds table-level constraints, indexes, schema and dialect options:

```python
__table_args__ = (
    UniqueConstraint("tenant_id", "email", name="uq_customers_tenant_email"),
    Index("ix_customers_tenant_created", "tenant_id", "created_at"),
    {"schema": "app"},
)
```

## Types

| Need | Type | Notes |
|---|---|---|
| Bounded text | `String(n)` | Length is enforced by the database on most engines; check the dialect. |
| Unbounded text | `Text` | Do not assume an index works on very long values. |
| Money | `Numeric(12, 2)` | Never `Float`; decide whether the application uses `Decimal`. |
| Instant | `DateTime(timezone=True)` | Store UTC; naive datetimes lose the zone. |
| Calendar date | `Date` | Distinct from an instant. |
| JSON | `JSON` / `JSONB` | In-place mutation is not tracked; use a mutable type or reassign. |
| UUID | `Uuid` | Native where available, otherwise a documented storage form. |
| Enum | Native enum or `String` + check | Native enum changes are dialect-specific and awkward to migrate. |
| Binary | `LargeBinary` | Keep large blobs out of hot rows or document retention. |

`TypeDecorator` is appropriate when the database representation and the Python value differ (for example an encrypted string or a custom enum). Document the storage form, comparison behavior and bind/result processing; a decorator that silently changes comparison semantics is a correctness bug.

Dialect-specific types (`JSONB`, `ARRAY`, `INET`, `TSVECTOR`) tie the mapping to that database. Accept that coupling deliberately and keep the test database on the same dialect where behavior matters.

## Keys, constraints and indexes

- Primary key: single surrogate or composite natural key; choose the order deliberately for composite keys.
- Foreign key: declare `ondelete` and `onupdate` to match the intended ownership, then make the ORM cascade consistent.
- Unique: prefer a composite `UniqueConstraint` for tenant-scoped uniqueness over a global unique column.
- Check: enforce ranges and state transitions the database can express.
- Index: cover foreign keys and frequent filters; use partial/expression indexes only with a matching query and a migration review.
- `index=True` on a column is convenient but unnamed by default; the naming convention gives it a stable name.

```python
Index("ix_orders_open", "customer_id", postgresql_where=text("status = 'open'"))
```

Partial and expression indexes are dialect-specific. Verify the generated DDL and that the query predicate matches the index expression.

## Mixins and shared columns

```python
class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
```

- Mixins are plain Python classes with mapped attributes; `MappedAsDataclass` changes constructor behavior.
- Audit columns are not free: `updated_at` with `onupdate` adds writes, and soft-delete flags change every query and unique index.
- Avoid a mixin that hides a tenant column without also enforcing the filter.

## Mapping versus the database

The ORM expresses tables, columns, keys and some constraints; it does not replace schema review. Normalization, index selectivity, partitioning, collation and database-specific defaults belong to `database` and the engine skill. Generate and read the DDL (`CreateTable`, `CreateIndex`) after a mapping change.

## Serialization boundary

Do not return mapped entities from an API boundary. Use a DTO/Pydantic model with explicit fields, or `load_only` for internal reads. Entity serialization can trigger lazy loads, recurse through relationships and expose internal columns. Validate the outbound shape separately from the mapping.

## Verification

- Compile the DDL and read it: `CreateTable`, constraint names, index names, nullability, server defaults.
- Apply it to a disposable database of the same dialect.
- Assert the invariants with tests that expect an `IntegrityError` for duplicates and nulls.
- Diff against the existing schema with Alembic `check` when the project uses migrations.
