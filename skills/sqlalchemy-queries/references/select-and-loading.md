# Select and loading

## When to load this reference

Load when constructing a 2.x `select()` statement, choosing loader options, consuming a `Result`, or reducing statement count and hydrated rows.

## Statement construction

```python
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import joinedload, selectinload

base = select(Order).where(Order.tenant_id == tenant_id)

recent = (
    base.where(Order.created_at >= since)
    .order_by(Order.created_at.desc(), Order.id.desc())
    .limit(50)
    .options(selectinload(Order.items))
)

count_stmt = select(func.count()).select_from(base.subquery())
```

- Reuse a base `select()` by chaining; each chained call returns a new construct.
- `select(Order)` returns entities. `select(Order.id, Order.total)` returns rows and avoids identity-map hydration.
- Aliases: `aliased(Order)` for self-joins and the same table twice in one statement.
- Joins: `select(Order).join(Order.customer)` follows a relationship; `join(Customer, Order.customer_id == Customer.id)` is explicit. `outerjoin` keeps parents without children.
- Aggregates: `func.count()`, `func.sum()`, `func.max()` with `group_by` and `having`.
- Window functions: `func.row_number().over(partition_by=..., order_by=...)`.
- `exists()` for semi-joins, `~exists()` for anti-joins; often cheaper than `DISTINCT`.
- CTEs: `stmt.cte("name")`; recursive CTEs use `cte(recursive=True)` with `union_all`.
- Set operations: `union`, `union_all`, `intersect`, `except_`.

## Filtering

| Need | Expression |
|---|---|
| Equality / null | `col == value`, `col.is_(None)` |
| Set membership | `col.in_([...])`; empty tuple behavior is dialect-sensitive |
| Pattern | `col.like("prefix%")`; leading wildcards defeat ordinary indexes |
| Range | `col.between(a, b)` or two comparisons |
| OR / AND / NOT | `or_`, `and_`, `not_` |
| Case | `case((cond, value), else_=...)` |
| Typed cast | `cast(col, type_)` |

A predicate on a function (`lower(email) == value`) needs an expression index to be indexed. That is a schema decision, not a query trick.

## Loader options

```python
stmt = (
    select(Order)
    .options(
        selectinload(Order.items).selectinload(OrderItem.product),
        joinedload(Order.customer),
        load_only(Order.id, Order.total),
    )
)
```

- `selectinload`: separate `IN` query. Best for collections with a bounded parent set.
- `joinedload`: same-statement join. Best for many-to-one/one-to-one; collections require `.unique()`.
- `subqueryload` is legacy; `immediateload` loads right after the parent query.
- `raiseload("*")` raises on any remaining lazy access; use it in serialization tests and async boundaries.
- `load_only`/`defer` reduce columns but can cause lazy loads if a deferred attribute is touched.
- `with_expression` adds a correlated scalar expression without loading the relationship.
- Nested options load only the declared depth; anything deeper still follows the mapping default.

## Result handling

```python
rows = session.execute(stmt).all()          # rows/tuples
orders = session.scalars(stmt).all()        # first column/entities
one = session.scalars(stmt).one()           # exactly one, else raises
maybe = session.scalars(stmt).one_or_none()
unique = session.execute(stmt).unique().scalars().all()
```

- `scalar_one()` raises on zero or many; `one_or_none()` allows zero; `first()` silently allows many and is easy to misuse.
- `Result.partitions(n)` and `yield_per(n)` stream in batches; close or exhaust the result and do not mutate the same rows while streaming.
- `session.get(Model, pk)` uses the identity map first and then the database; pass `with_for_update=True` for a locking read.

## N+1 detection

```python
from sqlalchemy import event

statements: list[str] = []

@event.listens_for(engine.sync_engine, "before_cursor_execute")
def _record(conn, cursor, statement, parameters, context, executemany):
    statements.append(statement)
```

- Use `engine.sync_engine` for an async engine.
- Reset per request, exercise the full response path (including serialization), and assert an upper bound.
- `echo=True` or the `sqlalchemy.engine` logger shows the same statements with bound parameters; redact them before sharing.
- Group repeated statements by shape and count. A loop of identical SELECTs by id is N+1; one `IN` query is the fix.
- If the ORM already loaded the parent objects, `selectinload` is usually clearer than a manual join; if only a subset of children is needed, a batched `in_` query is often best.

## Reducing rows and memory

- Project columns for read-only endpoints and exports.
- Bound the page before eager-loading collections.
- Avoid `joinedload` on multiple collections in one statement (cartesian row multiplication).
- Use `yield_per` for exports, not for interactive requests.
- Do not keep a session open while streaming a huge result if it accumulates identity-map state.

## Verification

1. Print compiled SQL for each variant.
2. Count statements per request before and after.
3. Check row counts and entity identity for duplicates.
4. Compare `EXPLAIN` output at the same data volume.
5. Assert the fallback path when a relationship is empty.
