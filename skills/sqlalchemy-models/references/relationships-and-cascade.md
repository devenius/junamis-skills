# Relationships, cascade and loading

## When to load this reference

Load when designing relationship direction and ownership, choosing a loading strategy, reviewing deletion behavior, or explaining why a collection is empty, duplicated or unexpectedly deleted.

## Direction and `back_populates`

```python
class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order", cascade="all, delete-orphan", passive_deletes=True
    )


class OrderItem(Base):
    __tablename__ = "order_items"
    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"))
    order: Mapped[Order] = relationship(back_populates="items")
```

- `back_populates` names the counterpart and keeps both sides synchronized in Python.
- `backref` creates the counterpart implicitly; useful for small code, harder to audit in a large mapping.
- With more than one foreign key between two tables, set `foreign_keys=` on both relationships or the mapper is ambiguous.
- Use `secondary=` for a simple many-to-many. Use an association object when the join row carries data (quantity, role, timestamp).
- Self-referential many-to-one needs `remote_side` to identify the "one" side.
- `uselist=False` is inferred for many-to-one/one-to-one; set it explicitly when the annotation cannot express the cardinality.

## Loading strategies

| Strategy | Statement shape | Strengths | Costs |
|---|---|---|---|
| `select` (default) | One query per relationship access. | Simple, lazy. | N+1; forbidden implicitly in async. |
| `selectin` | Separate `IN` query per relationship. | Predictable, works well for collections, no row multiplication. | Huge `IN` lists for unbounded parents. |
| `joined` | `LEFT OUTER JOIN` in the same statement. | One round trip for many-to-one. | Row multiplication for collections; requires `unique()`. |
| `subquery` | Separate subquery load. | Legacy; can be useful in narrow cases. | Extra round trip, less predictable. |
| `immediate` | Loads right after the parent query. | Predictable. | Additional query. |
| `raise` / `raiseload` | Raises instead of loading. | Catches accidental IO at the boundary. | Must provide explicit loading where needed. |
| `noload` | Leaves the attribute empty. | Never loads. | Dangerous: empty is indistinguishable from "no rows". |
| `dynamic` | Returns a query object. | Large collections with explicit filters. | Not a general async default; identity-map and lifetime caveats. |

Mapping-level `lazy=` is a default. Per-statement options override it:

```python
stmt = select(Order).options(selectinload(Order.items))
orders = session.scalars(stmt).all()

# joinedload on a collection: unique() is required
orders = session.execute(
    select(Order).options(joinedload(Order.items))
).unique().scalars().all()
```

- Prefer `selectinload` for collections and `joinedload` for many-to-one/one-to-one unless the plan says otherwise.
- `raiseload("*")` at a serialization boundary exposes hidden lazy loads in tests.
- Nested options (`selectinload(Order.items).selectinload(OrderItem.product)`) load a graph deliberately; undeclared depth still loads lazily.
- `contains_eager` is for a join you already wrote; it does not add the join for you.

## Cascade and deletion

`relationship.cascade` defaults to `"save-update, merge"`. Common choices:

- `"all, delete-orphan"`: parent owns children; removing a child from the collection deletes it.
- `"all, delete"`: deleting the parent deletes children, but removing from the collection does not.
- `passive_deletes=True`: the ORM does not load and delete children when the parent is deleted; the database `ON DELETE CASCADE` must exist.
- `passive_deletes="all"`: the ORM never touches children, even if they are loaded. Use only with a database-level cascade and a clear reason.

```python
foreign_key = ForeignKey("orders.id", ondelete="CASCADE")
items = relationship(cascade="all, delete-orphan", passive_deletes=True)
```

The ORM cascade and the database `ondelete` are two mechanisms. Mismatch causes either orphan rows or deletes the application did not intend. Prove the behavior with a test that creates a parent and children, deletes the parent, and counts the remaining rows both through the ORM and through raw SQL.

Cascade also affects flush ordering and can emit large numbers of statements for big collections. Bulk deletes bypass the ORM cascade; the database constraint is then the only protection.

## Common failure patterns

- **Duplicate parents** after `joinedload` on a collection: the result was not `unique()`d.
- **Collection empty**: `noload`, a stale identity-map object, or a relationship filter that does not match.
- **Unexpected delete**: `delete-orphan` plus removal from a collection, or a test that replaced the whole collection.
- **Orphans**: `passive_deletes=True` without a database cascade.
- **Ambiguous foreign key**: two FKs between the same tables and no `foreign_keys`.
- **Async lazy load**: default `select` strategy touched outside an awaited call.
- **Serialization recursion**: bidirectional relationships included in an entity dump.

## Verification

1. Compile and inspect the SQL for each loading strategy.
2. Count statements per request before and after.
3. Test collection add/remove, parent delete and orphan behavior.
4. Test both sync and async paths if both exist.
5. Confirm the FK index exists; cascades and joins depend on it.
