# Schema sources and version notes

## When to load this reference

Load when confirming that a column builder, constraint form, relations API or introspection behavior exists in the installed Drizzle version, or when dating a claim before advising.

## Version anchors (checked 2026-12-07)

| Package / line | Version | Date | Status |
|---|---|---|---|
| `drizzle-orm` | 0.45.4 | 2026-10-08 | Latest stable |
| `drizzle-orm` | 0.45.3 | 2026-09-21 | Stable; Netlify DB driver |
| `drizzle-orm` | 0.45.2 | 2026-03-27 | Stable; `sql.identifier()`/`sql.as()` escaping fix |
| `drizzle-kit` | 0.31.11 | 2026-09-21 | Latest stable Kit |
| `drizzle-orm` | 1.0.0-rc.6 | 2026-11-20 | Pre-release; relations/casing/codec changes |

`drizzle-orm` and `drizzle-kit` version independently. A 0.45 ORM with a v1 Kit is not a supported pairing for snapshot work; verify both before generating.

## Schema API by version

| Surface | 0.45.x | 1.0 RC |
|---|---|---|
| Table builders | `pgTable`, `mysqlTable`, `sqliteTable` | Same names, changed extra-config typing |
| Relations | `relations(table, ({ one, many }) => ...)`, `schema` option | `defineRelations`, `relations` option |
| Relational filters | Callback: `where: (t, { eq }) => eq(...)` | Object: `where: { id: 1 }` |
| Casing | `drizzle({ casing })` | `snakeCase.table(...)` / `camelCase.table(...)` |
| Codecs | Driver/column mapping | Reworked codec system; raw output can differ |
| Extra config return | Object or array accepted in the 0.45 era | Array form in current examples |

Do not translate an example silently. Read the installed types (`node_modules/drizzle-orm/**/*.d.ts`) or the matching release tag. The website documents v1.

## Column-builder checklist

- Does the dialect have this type at all? Arrays and `jsonb` are Postgres-only; `unsigned` is MySQL-specific.
- Does the builder require a length, precision or scale?
- What is the default mode (`number`/`string`, `date`/`string`)?
- Is the default database-side (`.default`) or client-side (`$defaultFn`)?
- Is nullability explicit on every non-optional column?
- Does the driver decode the type the way the application expects?
- Does `generate` emit the intended DDL, including enum/identity/generated column syntax?

## Docs map

| Topic | URL |
|---|---|
| Schema declaration | https://orm.drizzle.team/docs/sql-schema-declaration |
| Column types | https://orm.drizzle.team/docs/column-types |
| Indexes and constraints | https://orm.drizzle.team/docs/indexes-constraints |
| Relations | https://orm.drizzle.team/docs/relations |
| Generated columns | https://orm.drizzle.team/docs/generated-columns |
| Custom types | https://orm.drizzle.team/docs/custom-types |
| Views | https://orm.drizzle.team/docs/views |
| RLS | https://orm.drizzle.team/docs/rls |
| Kit pull | https://orm.drizzle.team/docs/drizzle-kit-pull |
| drizzle-zod | https://orm.drizzle.team/docs/zod |
| RQB v1 → v2 | https://orm.drizzle.team/docs/relations-v1-v2 |

Release notes:

- https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5
- https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6

## Engine references

- PostgreSQL data types: https://www.postgresql.org/docs/current/datatype.html
- PostgreSQL DDL and constraints: https://www.postgresql.org/docs/current/ddl-constraints.html
- MySQL 8.4 data types: https://dev.mysql.com/doc/refman/8.4/en/data-types.html
- SQLite type affinity: https://www.sqlite.org/datatype3.html
- SQLite `ALTER TABLE`: https://www.sqlite.org/lang_altertable.html

## Claim ledger

| Claim | Gate |
|---|---|
| `defineRelations` exists | v1 RC line only |
| `relations()` plus `schema` works | 0.45.x |
| `pgEnum` creates a database type | PostgreSQL (and CockroachDB with caveats) |
| `uniqueIndex().where(...)` works | Dialect support for partial indexes |
| Generated columns are expressible | Dialect + builder version |
| `pull` captures views/policies | Kit version and dialect |
| `casing` is a `drizzle()` option | 0.45.x, not v1 RC |
| `sql.identifier()` is safe | 0.45.2+ |
| A type change is safe online | Engine + table size + migration plan; not a schema-only claim |

## Maintenance

- Recheck npm dist-tags and GitHub releases before updating this file.
- Update the anchors and every version-gated sentence together.
- Never add a URL you did not open; never invent a builder name.
- Keep engine type semantics delegated to `postgresql`/`postgresql-schema` rather than duplicating them here.

## Sources

- Drizzle release 0.45.4, published 2026-10-08: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- Drizzle release 0.45.3, published 2026-09-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.3
- Drizzle release 0.45.2, published 2026-03-27: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- Drizzle Kit release 0.31.11, published 2026-09-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/drizzle-kit%400.31.11
- Drizzle 1.0.0-rc.5, published 2026-10-21: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5
- Drizzle 1.0.0-rc.6, published 2026-11-20: https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6
- Drizzle schema, column type, index and relation documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/sql-schema-declaration
- Drizzle Kit `pull`, accessed 2026-12-07: https://orm.drizzle.team/docs/drizzle-kit-pull
