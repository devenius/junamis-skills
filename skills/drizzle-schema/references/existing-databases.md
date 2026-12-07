# Existing databases: introspection and reconciliation

## When to load this reference

Load when adopting Drizzle for an existing database, running `drizzle-kit pull`, reconciling a pulled schema with hand-written tables, or explaining why generated DDL wants to drop an object Drizzle cannot model.

## What `pull` does

`drizzle-kit pull` connects to a live database, reads its catalog, and writes TypeScript table definitions. On recent Kit lines it can also emit a relations file. It does not:

- migrate data or create a migration history;
- preserve hand-written comments, custom types or business naming preferences;
- model every database object (triggers, policies, functions, extensions, custom indexes);
- guarantee that the pulled file matches the team's import layout or casing conventions.

Treat the output as a **draft**, not the new source of truth.

## Configuration

```ts
// drizzle.config.ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL! },
  casing: "snake_case", // only if the project uses it; verify against pulled names
});
```

For `pull`, point `out` at a scratch directory first. Pointing it at the real schema directory overwrites files before you have compared them. Some providers require a direct/admin connection for catalog access; a transaction pooler may not expose everything.

## Reconciliation workflow

1. **Freeze writes or use a read replica.** Do not diff a schema that is changing under you.
2. **Pull to scratch.** `drizzle-kit pull` with a temporary `out`.
3. **Diff by table.** Compare table names, column names/types, nullability, defaults, identity, enums, composite keys and indexes.
4. **Check naming.** Casing, quoted identifiers, schema qualification and reserved words are frequent mismatches.
5. **Identify unsupported objects.** Views, materialized views, triggers, functions, RLS policies, partitions, extensions, exclusion constraints and custom operator classes.
6. **Choose a representation.** Model what Drizzle supports; keep the rest in reviewed SQL migrations with comments.
7. **Generate from the reconciled schema.** The first diff should be empty or intentionally small. If it wants to drop a table you know exists, fix the schema path or config before proceeding.
8. **Baseline deliberately.** Record the starting migration state for each environment; see `drizzle-migrations`.

## Unsupported or partially supported objects

| Object | Typical status | What to do |
|---|---|---|
| View | Often supported on newer Kit lines; verify | Model it or keep `CREATE VIEW` in SQL; test dialect support |
| Materialized view | Dialect/version dependent | Keep in SQL; refresh strategy is an operations concern |
| Trigger / function | Not modelled | Keep in SQL migrations; document ownership |
| RLS policy | May be pulled on newer lines | Verify; policies are security-critical, keep a reviewed SQL source |
| Partitioned table | Partially supported | Model parent/partitions only if Kit can diff them; otherwise SQL |
| Extension type (`citext`, `vector`, `geometry`) | Needs a custom type | Declare `customType` or keep the column in SQL; verify driver mapping |
| Exclusion constraint | Not expressible | Keep in SQL; document the invariant |
| Custom/expression index | May be omitted | Add a custom SQL migration; do not let generation drop it |
| Sequence with custom options | Partially supported | Verify identity/serial output; otherwise SQL |
| Comment / grant | Not part of the schema model | Manage through SQL/ops; never assume `pull` captured it |

If an object is unsupported, the risk is not only a missing feature: Kit may see an unknown object and generate a drop or recreate. Never apply a generated migration that removes an object without an explicit decision.

## Naming and type mismatches

- **Casing:** `createdAt` in TypeScript may map to `created_at`; if the database uses quoted `createdAt`, a global casing option can double-apply. Check one table's generated DDL.
- **Enums:** Postgres enum values and order are part of the type. Pull may inline or name them differently; changing values is a migration, not a TypeScript edit.
- **Identity vs serial:** both produce auto-increment behavior but different DDL and insert semantics. Match the existing object.
- **Timestamps:** `timestamp` versus `timestamptz`, precision, and string/date mode affect both DDL and comparison.
- **Numeric:** pulled precision/scale may differ from the application's assumption; verify with a sample value.
- **Boolean in MySQL/SQLite:** `tinyint(1)` or integer may be pulled as a number; mapping it to `boolean` without checking the driver changes behavior.
- **JSON:** text columns may be pulled as `text`, not `json`; changing the type can rewrite the table.

## Verification queries

Use the provider's catalog, not only the TypeScript:

```sql
-- PostgreSQL: columns and types
select table_schema, table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema not in ('pg_catalog', 'information_schema')
order by table_schema, table_name, ordinal_position;

-- PostgreSQL: indexes and constraints
select tablename, indexname, indexdef from pg_indexes where schemaname = 'public';
select conname, contype, pg_get_constraintdef(oid) from pg_constraint
where connamespace = 'public'::regnamespace;
```

For MySQL use `information_schema.columns`, `statistics` and `table_constraints`; for SQLite use `pragma table_info`, `pragma index_list` and `sqlite_master`. Capture the output next to the pulled schema and review both.

## Promotion checklist

- [ ] Pull ran against a stable snapshot or replica.
- [ ] Every table/column type is accounted for, including defaults and nullability.
- [ ] Enums, identity, timestamps and numeric precision match the live database.
- [ ] Every index and constraint is either in the schema or in a documented SQL migration.
- [ ] Unsupported objects have an owner and a migration source.
- [ ] `generate` produces an empty/intentional diff.
- [ ] The baseline is recorded per environment and the first deployment was rehearsed on a copy.
- [ ] No generated migration drops an object without review.

## Sources

- Drizzle Kit `pull` documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/drizzle-kit-pull
- Drizzle Kit configuration reference, accessed 2026-12-07: https://orm.drizzle.team/docs/drizzle-config-file
- Drizzle custom types, accessed 2026-12-07: https://orm.drizzle.team/docs/custom-types
- PostgreSQL information schema and catalogs, accessed 2026-12-07: https://www.postgresql.org/docs/current/information-schema.html
- MySQL information schema, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/information-schema.html
- SQLite pragma documentation, accessed 2026-12-07: https://www.sqlite.org/pragma.html
