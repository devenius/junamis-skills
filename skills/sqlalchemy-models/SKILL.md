---
name: sqlalchemy-models
description: "Use for SQLAlchemy declarative mappings and the session/unit-of-work contract in Python: Mapped and mapped_column models, types, keys, constraints, indexes, relationships and cascade, naming conventions, session scope, identity map, flush/commit/expire behavior, and sync versus async sessions. Activate when defining or changing models, debugging detached or stale objects, or choosing eager versus lazy loading at the mapping level."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sqlalchemy
  category: data-persistence
  kind: capability
---

# SQLAlchemy models and sessions

## Purpose and activation

Define how Python objects map to tables and how long those objects live inside a `Session`. The distinctive responsibility is the session lifetime contract: object state (new, persistent, dirty, deleted, detached) and relationship access depend on it. Most SQLAlchemy production failures are not mapping syntax errors; they are sessions that are too long, too short, shared across requests, or used lazily after they close.

Activate when:

- defining or changing declarative models, columns, types, keys, constraints, indexes, mixins or naming conventions;
- setting up `sessionmaker`/`async_sessionmaker`, request-scoped sessions, `expire_on_commit` or test fixtures;
- debugging `DetachedInstanceError`, stale identity-map data, unexpected flushes or relationship state;
- choosing loading strategy at the mapping level (`lazy=`) versus at the statement site;
- modeling relationships, cascade and deletion behavior, soft delete or audit columns.

## When not to use

- **The mapping is settled and a statement is slow**: use `sqlalchemy-queries`.
- **Generating, reviewing or applying an Alembic revision**: use `sqlalchemy-migrations`.
- **Pydantic schema or response design with no session behavior**: use `backend-validation`.
- **Generic identity-map, unit-of-work or repository reasoning**: use `orm-patterns-mapping`.
- **Python typing or async language mechanics**: use `python`.
- **Table design, normalization or index theory independent of the ORM**: use `database`.
- **Tenant authorization policy**: use `authentication-authorization`; the ORM does not enforce it.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | SQLAlchemy, Alembic, Python and driver versions; 1.4-style or 2.x style; `Mapped` adoption. |
| Mode | `Session` or `AsyncSession`; engine creation; whether both exist. |
| Base and metadata | `DeclarativeBase` or `declarative_base()`; `MetaData` naming convention; schema qualification. |
| Session factory | `sessionmaker`/`async_sessionmaker` arguments, scope, teardown, `expire_on_commit`, `autoflush`. |
| Existing mapping | `lazy` defaults, cascade choices, `passive_deletes`, soft-delete filters, version columns. |
| Database | Dialect and server version; production versus test database; existing DDL. |
| Serialization | Pydantic/DTO boundary; fields that must never be exposed; where serialization happens relative to session close. |
| Tests | Fixtures, transaction rollback, async test support and disposable database. |

```bash
python -c "import sqlalchemy; print(sqlalchemy.__version__)"
rg -n "DeclarativeBase|declarative_base|Mapped\[|mapped_column|relationship\(|back_populates" .
rg -n "sessionmaker|async_sessionmaker|expire_on_commit|autoflush|lazy=|naming_convention" .
```

If the SQLAlchemy generation or sync/async mode cannot be established, stop and report the missing evidence rather than writing a mapping that only works on one.

## Workflow

1. **Discover.** Fill the table above. Record the base, naming convention, session factory and existing relationship policy.
2. **Extract invariants.** Identity, required fields, uniqueness (including tenant scope), cardinality, deletion behavior, concurrency and fields that must not be serialized.
3. **Map types precisely.** Match precision, timezone, nullability and JSON/enum semantics. Use `TypeDecorator` only with a clear contract.
4. **Declare relationships and ownership.** Choose `back_populates`, foreign-key direction, cascade and `passive_deletes` deliberately. Avoid an implicit many-to-many when the join row carries data.
5. **Define session scope.** One session per request/unit of work, explicit commit or rollback, a chosen `expire_on_commit`, and cleanup on every path.
6. **Choose loading at the right layer.** The default `lazy="select"` is a trap under async and during serialization. Use `lazy="raise"` or explicit statement options where accidental IO is unacceptable.
7. **Verify.** Create, update, delete, cascade, soft delete, rollback, detached access and async loading against a disposable database; inspect the DDL diff.
8. **Report.** State the session contract, mapping choices, loading consequences, DDL implications and serialization boundary.

### Declarative mapping in 2.x style

```python
from decimal import Decimal

from sqlalchemy import ForeignKey, MetaData, Numeric
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention={
        "ix": "ix_%(column_0_label)s", "uq": "uq_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
        "pk": "pk_%(table_name)s",
    })


class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id"), index=True)
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order", cascade="all, delete-orphan", passive_deletes=True
    )
```

`Mapped[T]` drives nullability: a non-optional annotation maps `NOT NULL` unless `mapped_column(nullable=True)` overrides it. Verify the generated DDL rather than assuming.

## Types, keys, constraints and indexes

| Concern | Guidance |
|---|---|
| Text | `String(n)` for bounded identifiers; `Text` for unbounded content. Check the dialect's behavior. |
| Exact numbers | `Numeric(precision, scale)` for money; never `Float` for currency. |
| Time | `DateTime(timezone=True)` for instants; `Date` for calendar dates; store UTC and convert at the edge. |
| JSON | `JSON` is dialect-aware; `JSONB` on PostgreSQL when indexing/containment is needed. Mutations in place are not detected without a mutable extension or reassignment. |
| UUID / Enum | Native types where supported; otherwise a documented `TypeDecorator` or `String` plus a check constraint. |

- Declare primary keys explicitly; composite keys need a deliberate order.
- Foreign keys need indexes for joins, cascades and deletes on most engines.
- Use `UniqueConstraint` (it can span tenant columns) rather than only an application check.
- Use `CheckConstraint` for invariants the database can enforce.
- Name constraints through `MetaData.naming_convention` so Alembic can alter and drop them reliably.
- Partial and expression indexes are usually declared with `Index(..., sqlite_where=..., postgresql_where=...)` or `text()` expressions and must be reviewed in migrations.
- `__table_args__` carries constraints, indexes, schema and dialect options.

## Relationships, cascade and loading

```python
class OrderItem(Base):
    __tablename__ = "order_items"
    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"))
    order: Mapped[Order] = relationship(back_populates="items")
```

- `back_populates` keeps both sides synchronized in Python; `backref` is the older shorthand.
- `cascade="all, delete-orphan"` makes the parent own the child lifecycle in the unit of work. `passive_deletes=True` relies on database `ON DELETE CASCADE` instead of loading children; the two must be consistent or rows are orphaned or unexpectedly deleted.
- Use `foreign_keys=` when more than one foreign key exists between the same tables, and `secondary=` or an association object for many-to-many. Prefer the association object when the join row has attributes.
- Self-referential relationships need `remote_side` for the many-to-one direction.

| `lazy` value | Behavior | Use when |
|---|---|---|
| `"select"` (default) | Emits a query on attribute access. | Interactive or sync code with a short, controlled object life. |
| `"selectin"` | Separate `IN` query for a collection. | Good default for collections loaded with a bounded parent set. |
| `"joined"` | Join in the same statement; collections need `unique()`. | Many-to-one/one-to-one where one extra join is cheap. |
| `"subquery"` | Legacy separate subquery load. | Rarely a first choice in 2.x. |
| `"raise"` | Raises instead of loading. | Async code and serialization boundaries where implicit IO must fail loudly. |
| `"noload"` | Leaves the collection empty. | Special cases only; dangerous if mistaken for "no rows". |
| `"dynamic"` | Returns a query-like object. | Large collections with explicit filtering; not a general async-friendly default. |

Mapping-level `lazy=` sets a default; statement-level options (`selectinload`, `joinedload`, `raiseload`) override it per query. Prefer explicit options at the use site for request-specific loading.

## Session and unit of work

- Object states: transient (not in a session), pending (added, not flushed), persistent (in the session and database), dirty (modified), deleted, detached (no session).
- The identity map returns the same object for the same primary key within one session. It can also return stale data after an external update; use `refresh()` or a new transaction when freshness matters.
- `add`/`add_all` stage objects. `flush` emits SQL and assigns generated keys. `commit` flushes and ends the transaction. `rollback` discards the transaction.
- `expire_on_commit=True` reloads attributes after commit. Serialize before closing the session or disable expiry deliberately.
- `autobegin` starts a transaction on the first statement; `Session.begin()` gives explicit scope. In SQLAlchemy 2.1 autoflush is unconditional on execution. `begin_nested()` is a SAVEPOINT where supported, not an independent transaction.
- A `Session` is not thread-safe and an `AsyncSession` is not safe for concurrent tasks. Scope per request or task.
- Optimistic concurrency uses a version column (`version_id_col`); pessimistic control uses `with_for_update()` with a bounded wait.

## Sync versus async sessions

`async_sessionmaker(engine, expire_on_commit=False)` is the common factory shape; `await session.get(Order, order_id)` is the awaited read.

- Every database call is awaited. Lazy loads and expired attributes cannot perform implicit IO and raise `MissingGreenlet`.
- SQLAlchemy 2.1 no longer installs `greenlet` by default; install the `asyncio` extra.
- Do not share one `AsyncSession` across `asyncio.gather` branches, and keep sync engines out of async request paths.

## Serialization boundary

Return DTOs/Pydantic models, not entities. Entity serialization can expose `password_hash`, tokens or tenant columns, trigger lazy loads after the session closes, and recurse through relationships. Select the fields explicitly, use `load_only`/`defer` where the entity is needed internally, and test that the response path performs no unexpected SQL.

## Correctness, security and operations

- Enforce identity, uniqueness and cardinality with database constraints as well as annotations; add tenant predicates or database policy, because mappings do not authorize.
- Choose deletion semantics deliberately: hard delete with cascade, soft delete with a partial unique index, or archive. Test each path.
- Keep migrations in step with the mapping: naming conventions, server defaults and type choices decide what autogenerate can detect.
- Avoid mutable JSON in-place edits without a mutable type or reassignment.

## Failure modes and recovery

- **Global or shared session**: identity-map leakage and races. Move to per-request/task scope with cleanup.
- **Detached access after close**: load needed attributes, serialize inside the session, or re-associate with `merge`.
- **Lazy load in async**: `MissingGreenlet`. Add explicit loaders and `lazy="raise"`.
- **`expire_on_commit` plus late serialization**: extra SELECTs or detached errors. Decide expiry against the response strategy.
- **Cascade surprise**: `delete-orphan` or `passive_deletes` deletes more or less than intended. Verify with a test that counts remaining rows.
- **No naming convention**: Alembic cannot reliably drop unnamed constraints. Add it before the schema grows.
- **Mutable JSON not persisted or failed transaction reused**: reassign the value / use a mutable type; roll back before retry.

## Verification and completion criteria

Complete when:

- the mapping's invariants are enforced by keys, constraints and indexes;
- the session scope, `expire_on_commit` and loading policy are stated and tested;
- cascade and deletion behavior have a test that counts rows;
- sync and async paths, if both exist, are each exercised;
- the generated DDL has been reviewed and the matching migration is identified;
- no check is claimed to have passed unless it was run.

```bash
python -m pytest -q tests/test_models.py    # the project's own test command may differ
alembic check                              # when the project uses Alembic
```

Test create/read/update/delete, rollback after an integrity error, detached access, collection loading under async, and tenant isolation with a negative case.

## Related first-party skills

- `sqlalchemy`, `sqlalchemy-queries` and `sqlalchemy-migrations`: family context, loading/index consequences, and turning mapping edits into reviewed revisions.
- `database`: normalization, keys, constraints, index design and dialect semantics.
- `python`: typing, async/await, context managers and dataclasses.
- `orm-patterns-mapping`: identity, lifecycle and relationship ownership independent of SQLAlchemy.
- `backend-validation`, `security` and `authentication-authorization`: DTO serialization, field exposure and tenant isolation.

## External recommendations

None. `catalog/external-skills.yaml` has no verified SQLAlchemy recommendation; use the official ORM mapping and session documentation.

## Sources

Checked 2026-12-08; versions and caveats are in `references/sources.md`.

- SQLAlchemy 2.1 documentation, <https://docs.sqlalchemy.org/en/21/> (2.1.10, 2026-12-04).
- Declarative tables, <https://docs.sqlalchemy.org/en/21/orm/declarative_tables.html>.
- Relationship configuration and API, <https://docs.sqlalchemy.org/en/21/orm/relationships.html>.
- Session basics and transaction management, <https://docs.sqlalchemy.org/en/21/orm/session.html>.
- Asyncio extension, <https://docs.sqlalchemy.org/en/21/orm/extensions/asyncio.html>.
- Alembic naming conventions, <https://alembic.sqlalchemy.org/en/latest/naming.html>.

## Reference map

- `references/mapping.md`: 2.x declarative constructs, types, constraints, indexes and naming.
- `references/relationships-and-cascade.md`: direction, `back_populates`, secondary tables, cascade, `passive_deletes` and loading strategies.
- `references/session-and-unit-of-work.md`: identity map, object lifecycle, commit/flush/expire, scope, concurrency and async rules.
- `references/sources.md`: official pages, versions, defaults and verification dates.
