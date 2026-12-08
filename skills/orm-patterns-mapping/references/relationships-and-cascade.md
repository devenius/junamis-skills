# Relationships and cascade

Relationships are where mapping decisions become data-integrity decisions.
Decide ownership, cardinality and deletion authority before writing annotations.

## Ownership

- **Owning side** holds the foreign key and is responsible for persistence.
  In SQLAlchemy it is the side with `foreign_keys`/`back_populates`; in TypeORM
  the side with the join column; in Prisma the model that declares
  `@relation(fields: [...])`.
- **Inverse side** is a navigation convenience. Mark it read-only (`viewonly`
  in SQLAlchemy) when it must not write.
- Both sides writing the same column is a classic source of duplicate updates
  and lost changes.

## Aggregate boundaries

An aggregate is a consistency boundary: objects inside it change together in
one transaction. Ask:

1. Does this object have meaning or lifecycle without the parent? If yes, it is
   probably a separate aggregate.
2. Can it be updated independently without violating an invariant? If yes,
   separate.
3. Is it always loaded with the parent and small? If yes, embedding may fit.

A common mistake is making the aggregate too large, so every change locks a
huge graph. Another is making it too small, so an invariant spans transactions.

## Embedded versus related

| Use | When |
|---|---|
| Embedded value / JSON / composite | No identity, always loaded, never queried independently, schema is an implementation detail |
| Separate table | Identity, lifecycle, independent querying, or referential integrity needed |
| Denormalized copy | Read performance dominates and staleness is acceptable |

JSON columns are convenient but move validation and indexing out of the database.
If you filter or join on a field, it usually deserves a column.

## Cascade and referential actions

There are two cascade systems, and they can both run:

- **Database `ON DELETE` / `ON UPDATE`**: enforced by the database for every
  writer, including raw SQL.
- **ORM cascade**: the unit of work decides to delete, null or orphan related
  objects.

Choose one authority per relationship:

- Prefer database `ON DELETE CASCADE` for hard deletes when the child cannot
  exist alone, and configure the ORM to defer (`passive_deletes=True` in
  SQLAlchemy) instead of double-deleting.
- Use ORM `delete-orphan` when removing a child from a collection should delete
  it, which the database cannot express.
- Use `ON DELETE SET NULL` only when the column is nullable and the child is
  meaningful without the parent.
- `RESTRICT`/`NO ACTION` is the safe default for data you cannot lose.

Test deletion at both levels: delete through the ORM and through raw SQL.

## Soft delete

- Filter consistently: a default scope, a repository predicate or a database
  view. Partial filters cause "deleted" rows to reappear.
- Uniqueness: a plain unique index includes deleted rows. Use a partial unique
  index on the active rows if the database supports it.
- Cascade: database cascades do not understand "soft"; decide whether children
  are soft-deleted too.
- Audit and restore: keep `deleted_at` and `deleted_by`, and define who may
  restore.

## Inheritance

| Strategy | Shape | Trade-off |
|---|---|---|
| Single table | One table, discriminator, nullable subtype columns | Simple queries; many nulls; wide table |
| Joined | Base plus subtype tables | Normalized; joins per query |
| Concrete table | One table per type | No shared query without UNION; duplicated columns |

Choose from query and schema needs. Inheritance for code reuse alone often
produces painful polymorphic queries.

## Many-to-many

An implicit join table is fine until the link needs attributes (role, position,
timestamps, tenant). Migrating later means creating an entity, backfilling and
rewiring every query. If attributes are plausible, model an explicit
association entity now.

## Review checklist

- [ ] Owning side named for each relationship.
- [ ] Aggregate boundary documented.
- [ ] Cascade authority chosen (ORM or database) and tested.
- [ ] Soft-delete filter and uniqueness reviewed.
- [ ] Join entity used when the link has data.
- [ ] Deletion behavior tested for parent, child and orphan paths.
