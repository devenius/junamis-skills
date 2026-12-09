# Strapi configuration

Checked 2026-12-09 against Strapi 5 documentation. Configuration defaults change between releases; read the detected version's Configuration pages before quoting a default.

## Where configuration lives

Configuration is code in `config/`, loaded per environment. A file exports a function that receives `{ env }`, which reads environment variables with optional defaults.

```js
// config/server.js
module.exports = ({ env }) => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  app: { keys: env.array('APP_KEYS') },
});
```

Environment-specific overrides go in `config/env/<environment>/`, for example `config/env/production/database.js`. Values from the environment win over defaults in code. Never commit real secrets; commit the variable names and a documented example.

## Base configuration files

| File | Required | What it controls |
|---|---|---|
| `config/database` | Yes | Knex connection: client, connection object, pool, debug, plus Strapi `settings`. |
| `config/server` | Yes | Host, port, app keys, proxy, cron enablement, webhooks. |
| `config/admin` | Yes | Admin panel URL, secrets, API token salt, preview settings, SSO-related settings. |
| `config/middlewares` | Yes | The Koa middleware stack, including security headers, CORS, body parsing, sessions and the public/static middleware. |
| `config/api` | Optional | General REST response settings and related parameters. |
| `config/plugins` | Conditional | Enable, disable or configure plugins: Upload provider, GraphQL, email, i18n and others. |
| `config/features` | Optional | Future flags. A flag can add or remove schema fields; treat enabling and disabling as a migration. |
| `config/typescript` | Conditional | Strapi-specific TypeScript settings on top of `tsconfig.json`. |

Lifecycle functions for the application itself (`register`, `bootstrap`, `destroy`) live in `src/index`.

## Database

```js
// config/database.js
module.exports = ({ env }) => ({
  connection: {
    client: env('DATABASE_CLIENT', 'postgres'),
    connection: {
      connectionString: env('DATABASE_URL'),
      host: env('DATABASE_HOST', 'localhost'),
      port: env.int('DATABASE_PORT', 5432),
      database: env('DATABASE_NAME', 'strapi'),
      user: env('DATABASE_USERNAME', 'strapi'),
      password: env('DATABASE_PASSWORD', 'strapi'),
      ssl: env.bool('DATABASE_SSL', false),
      schema: env('DATABASE_SCHEMA', 'public'),
    },
    pool: { min: env.int('DATABASE_POOL_MIN', 2), max: env.int('DATABASE_POOL_MAX', 10) },
  },
  settings: {
    forceMigration: env.bool('DATABASE_FORCE_MIGRATION', true),
    runMigrations: env.bool('DATABASE_RUN_MIGRATIONS', true),
  },
});
```

For SQLite, use `client: 'sqlite'` with `connection: { filename: ... }` instead of the server keys.

Supported clients (Strapi 5): `postgres`, `mysql`, `sqlite`. The `sqlite` client uses `better-sqlite3`, `mysql` uses `mysql2`, and `postgres` uses `pg`. Supported database versions at the check date: PostgreSQL 17 recommended / 14 minimum, MySQL 8.4 / 8.0, MariaDB 11.4 / 10.3, SQLite 3. MongoDB and other NoSQL stores are not supported.

Two settings deserve care:

- `forceMigration` (default `true`) allows schema sync to **drop** tables, columns, indexes and foreign keys no longer present in the content-type schemas. Despite the name, it is not the migration switch. Setting it to `false` prevents the drop but the schema is still recorded, so a later `true` may not drop the skipped object.
- `runMigrations` (default `true`) runs files in `database/migrations` before schema sync. Strapi's own internal migrations and schema sync run regardless.

Strapi expects to own the database it connects to. Pointing it at a pre-existing database or a v3 database is unsupported and can lose data.

For short-lived credentials (for example RDS IAM tokens), `connection.connection` may be a function returning fresh credentials with an `expirationChecker`; this is a recent 5.x capability, so verify it on the detected version.

## Server, admin and security settings

- `config/server` holds the listen address, proxy trust, and webhook/cron settings. Behind a reverse proxy, configure proxy trust deliberately; incorrect trust lets clients spoof their address.
- `config/admin` holds the admin URL, preview configuration and the secrets used to sign admin sessions and API tokens. These must come from the environment and differ per environment.
- Secrets typically include app keys, an admin JWT secret, an API token salt, a transfer token salt, a users-permissions JWT secret, and an encryption key in recent 5.x versions. Treat every one as a credential: rotate on exposure and never log them.
- CORS, security headers, body limits and session middleware are configured in `config/middlewares`. Narrow CORS to known origins rather than reflecting any origin.

## API exposure

Exposure is not only configuration: it is the combination of:

1. the content type's routes existing (`src/api/<name>/routes`),
2. the role or token having permission for `find`, `findOne`, `create`, `update`, `delete` on that content type,
3. the public role's permissions for anonymous traffic.

Check all three. A content type with a permissive public role is an open API even if no front end calls it. API tokens are configured through the admin and can be full-access or read-only depending on their type; scope them per content type where possible.

## Environment handling

- Use `config/env/<env>` for environment-specific overrides instead of branching inside one file.
- Keep `.env` out of version control; commit `.env.example` with names and non-secret defaults.
- Strapi Cloud and self-hosted deployments inject variables differently. Read the platform's page rather than assuming a local `.env` exists.
- Feature flags belong to a version and can be removed. Record why a flag was enabled, and have a plan for when it disappears.
