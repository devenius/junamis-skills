# Dialect and inheritance

## Why the dialect matters at the entity layer

The decorator is portable; the DDL it produces is not. The same `@Column` can become different types, constraints and `ALTER` behavior per database. Verify the server version and defer engine specifics to `postgresql`, `mysql` or `sqlite`.

## PostgreSQL

- Rich types: `jsonb`, native arrays (`array: true`), native enum types, `uuid`, `timestamptz`, `numeric`, range and spatial types.
- `@PrimaryGeneratedColumn("uuid")` and `@Generated("uuid")` are available.
- Case-sensitive identifiers: double quotes are required unless a naming strategy normalizes names.
- Concurrent index creation (`CREATE INDEX CONCURRENTLY`) cannot run inside a transaction; it needs `migrationsTransactionMode: none`.
- `FOR UPDATE` is rejected on the nullable side of an outer join; lock with inner joins in the QueryBuilder.

## MySQL / MariaDB

- `unsigned` integers, native `enum`, `datetime(6)` precision, `json` type.
- TypeORM 1.x uses `mysql2` only; the old `mysql` client is unsupported.
- `width` and `zerofill` column options were removed in 1.x because MySQL 8.4 removed them.
- DDL causes an implicit commit; a failed migration may leave a partially applied schema.
- `varchar` length is mandatory; default charset/collation (prefer `utf8mb4`) affects indexes and comparisons.

## SQLite

- Type affinity rather than strict types; `STRICT` tables change that.
- TypeORM 1.x uses `better-sqlite3` (`type: "better-sqlite3"`); the `sqlite3` package was dropped.
- Limited `ALTER TABLE`: many changes are implemented as create-copy-drop-rename, which is risky for data and foreign keys.
- `simple-enum` becomes a string column plus CHECK; no native enum.
- Arrays are stored as comma-separated text; enum array values must not contain commas.
- Partial indexes are supported by SQLite but may need a raw migration.

## Embedded entities

```ts
export class Name {
  @Column() first: string
  @Column() last: string
}

@Entity()
export class User {
  @PrimaryGeneratedColumn() id: number
  @Column(() => Name) name: Name
}
```

Embedded columns are flattened into the owning table with the property prefix (`nameFirst`, `nameLast`). They are composition, not a separate table. Nested embeds are allowed. Use explicit `name` options when the generated column names matter for an existing schema.

## Inheritance

### Single-table inheritance

```ts
@Entity()
@TableInheritance({ column: { type: "varchar", name: "type" } })
export class Content { /* shared columns */ }

@ChildEntity()
export class Post extends Content { /* post-only columns */ }
```

- One table, a discriminator column, and nullable columns for every subclass.
- Reads are simple; the table grows wide and constraints cannot easily target one subclass.

### Concrete-table inheritance

```ts
@Entity()
export class Post extends BaseEntityWithId { /* own table */ }
```

- Each entity gets its own table; shared columns are duplicated.
- Queries across subtypes need unions; no polymorphic relation.

### Composition

Embedded entities or explicit relations often model reuse better than inheritance. Choose based on query needs, not code convenience.

## Migration coupling

Every mapping edit is a potential DDL change:

- rename vs drop/add (TypeORM cannot infer intent);
- nullable to NOT NULL (needs backfill);
- type narrowing (may lose data);
- index and FK churn.

Always generate into a disposable database, read the SQL, and apply through `typeorm-migrations`.
