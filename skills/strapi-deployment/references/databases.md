# Databases

## When to load this reference

Load when configuring Strapi's database connection, choosing a production engine, diagnosing a boot or migration failure, or deciding whether a schema change is safe.

## Supported engines

| Database | Recommended | Minimum | Config `client` | Driver |
|---|---|---|---|---|
| PostgreSQL | 17.0 | 14.0 | `postgres` | `pg` |
| MySQL | 8.4 | 8.0 | `mysql` | `mysql2` |
| MariaDB | 11.4 | 10.3 | `mysql` | `mysql2` |
| SQLite | 3 | 3 | `sqlite` | `better-sqlite3` |

Strapi does not support MongoDB or any NoSQL database, nor "cloud-native" databases such as Amazon Aurora or Google Cloud SQL. Do not point Strapi at a database it did not create or at a Strapi v3 database; the Strapi team does not support that and data loss is likely.

SQLite is fine for a single instance with a persistent disk. Use a server database for multiple instances, concurrent writers or managed backups.

## Configuration shape

`config/database.js|ts` has two objects:

```js
module.exports = ({ env }) => ({
  connection: {
    client: 'postgres',
    connection: {
      host: env('DATABASE_HOST'),
      port: env.int('DATABASE_PORT', 5432),
      database: env('DATABASE_NAME'),
      user: env('DATABASE_USERNAME'),
      password: env('DATABASE_PASSWORD'),
      ssl: env.bool('DATABASE_SSL', false) && {
        rejectUnauthorized: env.bool('DATABASE_SSL_REJECT_UNAUTHORIZED', true),
      },
      schema: env('DATABASE_SCHEMA', 'public'),
    },
    pool: { min: 0, max: 10 },
    acquireConnectionTimeout: 60000,
  },
  settings: {
    forceMigration: env.bool('DATABASE_FORCE_MIGRATION', true),
  },
});
```

- `connectionString` overrides the individual connection fields when set.
- The `connection` object is passed to Knex, so additional Knex options are allowed.
- `pool` must fit the database's connection limit across all Strapi instances.
- `ssl` can be a boolean or an object with certificate content.

## Settings

| Setting | Default | Effect |
|---|---|---|
| `forceMigration` | `true` | Allows schema sync to drop tables, columns, indexes and foreign keys no longer in the schema. `false` skips drops. |
| `runMigrations` | `true` | Runs your files in `/database/migrations`. Does not affect schema sync. |
| `useTypescriptMigrations` | `false` | Reads migration files from the build directory for TypeScript migrations. |
| `queryTimeout` | unset | Cancels a query that runs too long. |
| `poolTimeoutDiagnostics` | `true` | Adds pool state and event-loop detail to acquire-timeout errors. |

`forceMigration` is not a migration switch. Even with `false`, Strapi records the new schema as the reference, so an object whose deletion was skipped is no longer tracked.

## What happens on boot

1. Strapi loads content-type and component schemas and validates relations.
2. It runs pending migrations: your files first, then Strapi's internal ones, each in a transaction and tracked so they run once.
3. It syncs the schema: create tables and columns, drop objects that are no longer in the schema, then alter the rest.
4. It persists the resulting schema as the reference for the next boot.

Steps 2 and 3 are skipped when nothing changed. Strapi compares its own schema files, not the live database, so manual database edits are neither detected nor reverted.

## Data-loss rules

- Deleting a content type deletes its table and data on next boot, with no confirmation, in every environment.
- Renaming a field or content type can look like a drop plus a create.
- Write a migration to copy or transform data before the destructive sync.
- Migrations run against the old schema; write `up()` for the state before the change.
- Strapi has no down migrations. Reverting means a manual migration or a database restore.
- Take a database backup and test the change in staging before deploying a schema change.

## Multiple instances

Several instances booting a schema-changing release can race. Start one instance, let migrations and sync finish, then start the others. When the schema is unchanged there is nothing to race.

## Diagnosis

| Symptom | Check |
|---|---|
| Connection refused or timeout | Host, port, firewall, SSL mode, credentials, pool exhaustion |
| `relation does not exist` | Schema name, search path, whether migrations ran |
| Table vanished | A content type was removed or renamed; restore from backup |
| Migration failed | The transaction rolled back; read the error, fix `up()`, retry |
| Acquire timeout | Pool too small, long queries, leaks; enable diagnostics |
| Charset or collation errors (MySQL) | `charset`/`collation` in the connection options |
| Timezone mismatch | The `timezone` connection parameter |

Use the detected database's own tooling (`psql`, `mysql`, `sqlite3`) for inspection, and `postgresql-operations` or the matching skill for server tuning.
