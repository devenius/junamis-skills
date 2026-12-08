# Relations and cascade

## Choosing the relation

| Relationship | Decorator | Owning side |
|---|---|---|
| One-to-one | `@OneToOne` | Side with `@JoinColumn` (required) |
| One-to-many / many-to-one | `@OneToMany` + `@ManyToOne` | `@ManyToOne` holds the FK |
| Many-to-many | `@ManyToMany` | Side with `@JoinTable` |

Rules:

- A `@OneToMany` needs a matching `@ManyToOne`; it cannot exist alone.
- `@OneToOne` requires `@JoinColumn` on exactly one side.
- `@ManyToMany` with attributes on the relationship (role, joinedAt) should be an explicit join entity with two `@ManyToOne` relations.
- Self-relations need an explicit inverse side and careful tree queries.

```ts
@Entity()
export class Membership {
  @PrimaryGeneratedColumn() id: number
  @Column() role: string
  @ManyToOne(() => User, (user) => user.memberships, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User
  @ManyToOne(() => Team, (team) => team.memberships, { onDelete: "CASCADE" })
  @JoinColumn({ name: "teamId" })
  team: Team
}
```

## Join columns and tables

- `@JoinColumn()` creates `propertyName + referencedPrimaryKey` (for example `userId`). Override with `{ name }` and `{ referencedColumnName }`.
- Composite joins pass an array of column descriptors.
- `@JoinTable()` describes the junction table; override its table name and both join columns when naming matters.
- `@RelationId` exposes the FK value without loading the relation; useful for DTOs.

## Relation options

| Option | Default | Meaning |
|---|---|---|
| `eager` | `false` | Load with every `find*` query |
| `lazy` | `false` | Property is a `Promise` resolved on access |
| `cascade` | `false` | Persist related entities through `save`/`remove`; can be `true` or an array of `insert`, `update`, `remove`, `soft-remove`, `recover` |
| `onDelete` | `RESTRICT` | Database FK action on parent delete: `RESTRICT`, `CASCADE`, `SET NULL`, `NO ACTION` (dialect permitting) |
| `nullable` | `true` | Whether the FK may be NULL; `false` on owning relations also switches loading to INNER JOIN in 1.x |
| `orphanedRowAction` | `nullify` | What happens to a child removed from a saved parent's collection: `nullify`, `delete`, `soft-delete`, `disable` |

Decide each explicitly. Defaults are not domain decisions.

## Cascade versus database FK actions

Two independent mechanisms:

- **TypeORM cascade** acts when you call `save`/`remove` with related entities populated on the object.
- **Database `onDelete`/`onUpdate`** acts on the SQL DELETE/UPDATE, regardless of the ORM.

Both set to CASCADE can produce surprising double deletion; neither alone protects against a raw SQL delete. Choose one primary mechanism per relationship and document it.

Cascade remove only traverses relations that are actually loaded on the instance. Load them before removing, or the children are left behind (or the delete fails).

## Soft delete

`@DeleteDateColumn` plus `softRemove`/`softDelete` marks rows deleted. Default queries exclude them; use `withDeleted: true` to include them and `recover()` to restore.

- Decide whether relations point to soft-deleted rows and whether `onDelete` should be `SET NULL`.
- Unique constraints usually still see soft-deleted rows; a partial unique index on the "active" predicate may be required.
- Cascade `soft-remove`/`recover` must be enabled explicitly.

## Many-to-many caution

The implicit junction table is convenient until you need metadata, ordering, tenant scope or an audit trail. Converting it later is a data-preserving redesign: create the join entity, backfill from the junction table, switch code, then drop the old table.

## Checklist

- [ ] Owning side and join column/table are explicit.
- [ ] FK columns are indexed.
- [ ] `onDelete` matches the domain rule.
- [ ] Cascade list is minimal.
- [ ] Orphan behavior is chosen.
- [ ] Soft-delete interaction is tested.
- [ ] Loading strategy is explicit (see `loading-strategy.md`).
