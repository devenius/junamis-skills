# Columns and keys

## Identity

```ts
@PrimaryGeneratedColumn()             // auto-increment integer
id: number

@PrimaryGeneratedColumn("uuid")       // generated UUID
id: string

@PrimaryColumn()                     // caller-assigned
tenantId: string
```

- Composite keys: multiple `@PrimaryColumn()` properties, or `@PrimaryGeneratedColumn()` plus another `@PrimaryColumn()`.
- Prefer a stable, opaque key for public APIs and a separate natural unique constraint for business identity.
- `bigint` maps to `string` in TypeScript because JavaScript numbers lose precision. Do not cast it to `number` for IDs.

## Lifecycle columns

| Decorator | Set when | Notes |
|---|---|---|
| `@CreateDateColumn()` | Insert | Managed by TypeORM, not the caller |
| `@UpdateDateColumn()` | `save`/`upsert` update | Not set by direct `update()` in every path; verify |
| `@DeleteDateColumn()` | Soft delete | Makes the default query scope exclude deleted rows |
| `@VersionColumn()` | Each `save` | Optimistic concurrency counter |

Use `timestamptz` (Postgres) or the dialect equivalent for timestamps, and decide whether the application or database owns the clock. `@DeleteDateColumn` is not a substitute for an audit trail.

## Column options that change behavior

| Option | Default | Why it matters |
|---|---|---|
| `nullable` | `false` (columns) / `true` (relations) | A NOT NULL column added to a populated table needs a default or backfill |
| `select` | `true` | `false` hides the column from normal reads; not a security boundary |
| `default` | none | Database-level default; distinguish from application default |
| `length` | driver default | Truncation or rejection differs per dialect |
| `precision`/`scale` | driver default | Required for money and exact numerics |
| `unsigned` | false | MySQL integer option only |
| `transformer` | none | Runs on every read/write; can hide or corrupt values |
| `enum`/`array` | none | Dialect support varies |
| `update`/`insert` | `true` | Set `update: false` for write-once columns |
| `utc` | `false` | Applies to `date` columns only |

In TypeORM 1.x the deprecated `readonly` option was removed: use `update: false` (the opposite value).

## Type mapping

| Domain value | Recommended column | Avoid |
|---|---|---|
| Money | `decimal`/`numeric` with precision and scale, or integer minor units | `float`, `number` |
| IDs | `bigint` (string) or UUID | `int` that will overflow |
| Status | `simple-enum` or a lookup table | Free-form string without a constraint |
| JSON document | `jsonb` (Postgres), `json` (MySQL), `simple-json` (portable fallback) | `simple-json` for data you need to query |
| Arrays | Native `array` where supported | Comma-joined `simple-array` for queryable data (values must not contain commas) |
| Timestamps | timezone-aware type | Local-time `datetime` without discipline |
| Booleans | Native boolean | `tinyint` unless the dialect requires it |

## Nullability precision

- Decide per column: is empty string valid? Is zero different from absent?
- A nullable column with a unique constraint still allows multiple NULLs in most databases; do not rely on it for "unique when present".
- Adding NOT NULL to an existing table requires a default, a backfill, or a two-step migration.
- `strictPropertyInitialization` in TypeScript conflicts with decorated properties that are assigned by the ORM; use `!` or make the type accurate rather than lying globally.

## Constraints and indexes

```ts
@Entity()
@Index(["tenantId", "email"], { unique: true })
@Check(`"balance" >= 0`)
export class Account {
  @PrimaryGeneratedColumn() id: number
  @Column() tenantId: string
  @Column() email: string
  @Column("decimal", { precision: 19, scale: 4 }) balance: string
}
```

- Always index foreign-key columns that are filtered or joined.
- Use composite indexes with equality columns first, then range/sort columns.
- `@Index({ synchronize: false })` lets TypeORM ignore an index you create manually (expression, partial, trigram).
- Concurrent index creation is a database behavior; TypeORM can emit `CONCURRENTLY` with `{ concurrent: true }` only when `migrationsTransactionMode: none`.
- TypeORM does not express every check, partial index or trigger. Record those for a raw migration.

## Listeners and subscribers

- Entity listeners (`@BeforeInsert`, `@AfterLoad`, `@BeforeUpdate`, `@AfterRemove`, …) live on the entity and run in process.
- Subscribers implement `EntitySubscriberInterface` and are registered in the DataSource `subscribers` option; they can observe many entities.
- Use them for cross-cutting, non-critical work (audit stamps, normalization). Do not put authorization, external calls or expensive queries in them, and remember they are skipped by bulk `update`/`delete` and raw SQL.
