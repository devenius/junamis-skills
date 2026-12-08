# Command matrix

All commands in TypeORM 0.3+/1.x read the DataSource from a file passed with `-d` (alias `--dataSource`). In 0.2 and early 0.3 the CLI read `ormconfig`; do not mix conventions.

## Commands

| Command | What it does | Safety |
|---|---|---|
| `typeorm migration:create path/to/Name` | Creates an empty `{TIMESTAMP}-Name.ts` migration | Safe; review and fill `up`/`down` |
| `typeorm migration:generate Name -d src/data-source.ts` | Diffs entities against the database and writes a migration | Development only; never an approved change |
| `typeorm migration:run -d src/data-source.ts` | Applies pending migrations in order | Controlled job; one runner |
| `typeorm migration:revert -d src/data-source.ts` | Runs `down` for the last migration | Does not restore data; test on a copy |
| `typeorm migration:show -d src/data-source.ts` | Lists applied/pending migrations | Read-only |
| `typeorm schema:log -d src/data-source.ts` | Prints SQL needed to sync the schema | Read-only; use to detect drift |
| `typeorm schema:sync -d src/data-source.ts` | Applies the diff directly | Destructive; effectively `synchronize` |
| `typeorm schema:drop -d src/data-source.ts` | Drops the schema | Destroys data; never in production |

Useful flags:

- `-p` / `--pretty` formats generated SQL over multiple lines.
- `--transaction all|each|none` overrides `migrationsTransactionMode` for this run.

The programmatic API also supports `dataSource.runMigrations({ fake: true })`, which records a migration as executed without running it (baselining). Check the installed CLI for a matching flag before using one.

```bash
# generate into a disposable database
pnpm exec typeorm migration:generate AddComment -d src/data-source.ts -p

# inspect before applying
pnpm exec typeorm migration:show -d src/data-source.ts
cat src/migrations/*AddComment.ts

# apply in the controlled environment
pnpm exec typeorm migration:run -d src/data-source.ts

# confirm no drift remains
pnpm exec typeorm schema:log -d src/data-source.ts
```

The binary may be `typeorm-ts-node-commonjs`, `typeorm-ts-node-esm` or `typeorm` depending on how the project runs TypeScript. Check `package.json` scripts rather than inventing one.

## DataSource configuration

```ts
export default new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [__dirname + "/entities/**/*{.js,.ts}"],
  migrations: [__dirname + "/migrations/**/*{.js,.ts}"],
  synchronize: false,
  migrationsRun: false,                 // default
  migrationsTableName: "migrations",     // default
  migrationsTransactionMode: "all",      // default
})
```

- Include both `.js` and `.ts` globs when the CLI runs TypeScript and production runs compiled JavaScript.
- `migrationsRun: true` applies migrations on `initialize()`. It races across replicas; use a single job or a database lock.
- Keep one DataSource definition for app and CLI, or they can diverge.

## Environment rules

| Environment | Allowed |
|---|---|
| Local / disposable | `synchronize: true` or generate freely |
| Test | Run migrations against a disposable database |
| Staging | Reviewed migrations, production-like copy where possible |
| Production | Reviewed migrations only; `synchronize: false`; backup and approval |

Never paste a production `DATABASE_URL` into a generate command. Generation compares against whatever database it connects to.

## Baselining an existing database

1. Ensure `synchronize: false`.
2. Generate a migration from the existing schema (or write an idempotent baseline).
3. Review it; it may contain the whole schema.
4. Mark it applied with the fake option (`runMigrations({ fake: true })` when the schema already matches) or apply it if the database is empty.
5. Run `schema:log` to confirm zero drift.
6. Continue with normal migrations.

Back up first, and rehearse on a copy.
