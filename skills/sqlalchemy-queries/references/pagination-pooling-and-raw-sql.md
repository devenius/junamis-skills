# Pagination, pooling and raw SQL

## When to load this reference

Load when a page is slow at depth, a list endpoint needs a stable cursor, the pool is exhausted or misconfigured, raw SQL is involved, or a plan must be read without guessing.

## Offset versus keyset pagination

```python
# Offset: simple, but cost grows with depth and pages shift under writes
page = session.scalars(
    select(Order).order_by(Order.created_at.desc(), Order.id.desc())
    .offset(offset).limit(page_size)
).all()

# Keyset: stable and index-friendly with a unique, ordered key
page = session.scalars(
    select(Order)
    .where(or_(
        Order.created_at < last_created,
        and_(Order.created_at == last_created, Order.id < last_id),
    ))
    .order_by(Order.created_at.desc(), Order.id.desc())
    .limit(page_size)
).all()
```

- Offset still produces and discards the skipped rows. At depth, latency grows even with a good index.
- Keyset requires a unique tiebreaker and an index matching the order. Without both, rows can repeat or disappear.
- Cursor tokens should encode the ordering values, not an arbitrary offset. Sign or encrypt them if users must not tamper with filters.
- Backward paging needs the mirrored predicate and reversed order.
- Total counts are optional UI data: `select(func.count()).select_from(...)` can be the most expensive part of a list endpoint. Use a capped/approximate count when the product allows.
- `yield_per` streams large exports in partitions; it reduces memory, not query cost, and is not a substitute for pagination in an interactive request.

## Pool configuration

`QueuePool` defaults in SQLAlchemy 2.1: `pool_size=5`, `max_overflow=10`, `timeout=30`, `recycle=-1`, `pre_ping` off.

```python
engine = create_engine(
    url,
    pool_size=10,
    max_overflow=5,
    pool_timeout=10,
    pool_pre_ping=True,
    pool_recycle=1800,
)
```

- Maximum simultaneous connections per process is `pool_size + max_overflow`. Multiply by worker processes and add migration/admin connections; compare with the database's connection limit.
- `pool_pre_ping` costs a round trip per checkout but recovers from server restarts and idle disconnects.
- `pool_recycle` must be below the server or network idle timeout.
- `NullPool` opens/closes per checkout; use it behind an external pooler (PgBouncer, managed proxy) or for short-lived tools.
- With PgBouncer transaction pooling, session state (prepared statements, `SET`, temp tables, advisory locks) behaves differently. Configure the driver and pooler together.
- A leak looks like a timeout: inspect open sessions and connections before increasing limits.
- `engine.dispose()` on shutdown closes pooled connections.

## Raw SQL with bound parameters

```python
from sqlalchemy import bindparam, text

stmt = text("SELECT id, email FROM users WHERE email = :email AND tenant_id = :tenant")
rows = session.execute(stmt, {"email": email, "tenant": tenant_id}).all()

typed = text("SELECT id FROM users WHERE id = :id").bindparams(bindparam("id", type_=Integer))
```

- `text()` with a parameters dictionary is parameterized by the driver. f-strings, `%` formatting and concatenation are injection.
- `text().columns(User.id, User.email)` returns typed ORM columns so an ORM query can consume raw SQL.
- `literal_column()` and `column()` insert raw identifiers/expressions; never pass user input through them.
- For a dynamic identifier (table or column name), validate against an allowlist; bind parameters cannot represent identifiers.
- Test with quotes, `OR 1=1`, comment markers and unicode; assert the query still treats them as data.
- Redact bound parameters in logs; they can contain personal data or secrets.

## Reading a plan

```python
compiled = stmt.compile(engine, compile_kwargs={"literal_binds": True})
print(compiled)
print(session.execute(text("EXPLAIN " + str(compiled))).all())
```

- `EXPLAIN` estimates; `EXPLAIN ANALYZE` executes. Do not run `ANALYZE` on production without approval or a transaction that rolls back.
- Look for sequential scans on large tables, underestimated row counts, nested loops over many rows, sorts spilling to disk and repeated subplans.
- Compare the predicate to the index: leading wildcards, functions on the column, implicit casts and `OR` across columns can prevent index use.
- Missing or wrong indexes are a schema problem: route to `sqlalchemy-models`/`database`.
- SQLAlchemy's compiled-statement cache saves compilation time only; it caches neither rows nor identity-map lookups.

## Bulk statements

```python
session.execute(insert(Order), [{"id": 1}, {"id": 2}])       # executemany
ids = session.scalars(insert(Order).returning(Order.id)).all()
session.execute(update(Order).where(Order.status == "new").values(status="queued"))
```

- Bulk statements bypass per-object ORM events and can leave loaded objects stale; expire/refresh them.
- `RETURNING` support is dialect-dependent.
- ORM cascade does not run for Core bulk delete/update; rely on database constraints or handle children explicitly.

## Verification checklist

- Page boundaries: first, middle, last, empty; no duplicates or missing rows under concurrent inserts.
- Count query cost measured separately from the page.
- Pool: connection count under load, timeout behavior, recovery after a database restart.
- Raw SQL: hostile-input test and a typed-column check.
- Plan: before/after at the same data volume, with row estimates compared to actual counts where measured.
