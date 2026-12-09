# Adapters, migrations and deployment

Load when choosing infrastructure, moving schema changes between environments, customizing the admin, or planning a release and rollback. Verified against Payload 3.x documentation on 2026-12-09.

## Database adapters

Payload talks to the database through an adapter configured in `db`. The documented official adapters are:

| Adapter | Package | Engine | Model |
|---|---|---|---|
| MongoDB | `@payloadcms/db-mongodb` (`mongooseAdapter`) | MongoDB / Mongoose | Document; few migrations |
| Postgres | `@payloadcms/db-postgres` (`postgresAdapter`) | Postgres + Drizzle + node-postgres | Relational; migrations required outside development |
| Vercel Postgres | `@payloadcms/db-vercel-postgres` | Postgres variant | Same model, Vercel pooling |
| SQLite | `@payloadcms/db-sqlite` | SQLite + Drizzle | Local/small; transactions off by default |

The adapter is a separate dependency. Postgres requires a `pool` with a connection string. Choosing between them is a workload decision:

- MongoDB: dynamic fields, many blocks and arrays, heavy localization, simple document retrieval.
- Postgres: enforced relations and constraints, relational reporting, teams that will manage DDL migrations.

Payload features are broadly available across adapters; at the last check the Point field was not supported on SQLite. Confirm current parity in the adapter docs.

## Storage adapters

Uploads need a place that survives restarts. Documented official cloud storage packages include S3, Azure Blob, Google Cloud Storage, Uploadthing and Vercel Blob. They are installed and configured as plugins, typically with a bucket/container, credentials, and a public URL or CDN base. On ephemeral hosts, local disk storage loses files at restart.

Decide:

- private vs public files and how the delivery route authorizes them;
- file size/type limits and image processing;
- backup and lifecycle policy for the bucket;
- whether the CDN serves stale or deleted files.

## Migration workflow

Payload exposes migration commands through a project script, commonly `"payload": "cross-env PAYLOAD_CONFIG_PATH=src/payload.config.ts payload"` or a simpler `payload` binary invocation. Run them through the project package manager.

| Command | Purpose |
|---|---|
| `payload migrate` | Run all unapplied migrations in order |
| `payload migrate:create [name]` | Generate a migration from config/schema drift |
| `payload migrate:status` | Show applied and pending migrations |
| `payload migrate:down` | Roll back the last batch |
| `payload migrate:refresh` | Roll back all, then run all |
| `payload migrate:reset` | Roll back all migrations |
| `payload migrate:fresh` | Drop everything and run all migrations |

A migration exports `up` and `down`. With transactions enabled, each migration runs in a transaction and rolls back on failure. SQLite keeps transactions disabled by default and earlier changes may persist after a later failure. Pass `req` to Local API or adapter calls inside a migration to share the transaction.

Postgres flags worth knowing: `migrate:create --skip-empty` avoids the empty-migration prompt in CI, and `--force-accept-warning` accepts prompts.

## Development versus production

| Mode | Where | Rule |
|---|---|---|
| Drizzle `push` | Local development sandbox | Convenient; never mix with migrations on the same database |
| Generated migrations | CI/staging/production | Reviewed, committed and run once per environment |
| `prodMigrations` | Long-running server/container at startup | Convenient but can slow serverless cold starts |

Environment-specific config (a plugin enabled only in production) can make a local migration miss production tables. Generate with production-like configuration or keep separate migrations per environment.

A common CI build script:

```json
{
  "scripts": {
    "build": "next build",
    "payload": "payload",
    "ci": "payload migrate && next build"
  }
}
```

This requires the build environment to reach the database.

## Admin customization

The admin is a Next.js App Router application. Customize through `admin` config:

- `admin.user` selects the auth collection allowed into the panel.
- `admin.components` swaps root, collection, global and field components by file path, for example `'/src/components/Logout#MyComponent'`.
- `admin.importMap.baseDir` and `importMapFile` control component resolution.
- `admin.routes` and `admin.views` change or replace routes and whole views.
- `admin.dependencies` lets a plugin register a component import that is not otherwise referenced.
- Global admin styles live in `app/(payload)/custom.scss`; plugins inject styles through `admin.components.providers`.

Components are React Server Components by default; add `'use client'` for client components. The import map is generated at startup/HMR or with `payload generate:importmap`. Never edit it by hand: it is overwritten.

## Deployment checklist

1. Pin Payload, adapter, storage and Next.js versions; align all `@payloadcms/*` packages.
2. Provide `PAYLOAD_SECRET`, `DATABASE_URL` and storage/email/CDN variables per environment.
3. Choose a host with a persistent filesystem or a cloud storage adapter.
4. Run reviewed migrations before the build that needs them, or configure `prodMigrations` for a long-running server.
5. Build with the project's lockfile; for containers, Next.js `output: 'standalone'` is the documented shape.
6. Start the app, then smoke-test login, read, write, upload and API access.
7. Keep the previous image and a verified database backup.
8. Record the build SHA, plugin versions and migration status in the release notes.

## Rollback

Rollback is two artifacts, not one: the application image and the database schema.

- **Prefer forward fixes** when the schema change is additive and the old app can tolerate new columns.
- **Use `migrate:down`** only when the down migration was tested on a copy and the data it drops is expendable or backed up.
- **Restore the backup** when a migration corrupted or dropped data; then redeploy the matching image.
- **Never** run `migrate:reset` or `migrate:fresh` against production.
- **Rehearse** the rollback before the release, including the storage bucket state.

A migration whose `down` is empty is irreversible. Mark it as such and require a backup before running it.

## Version notes

- Payload 3.95.0 at the check date; the research anchor was 3.94.2 (2026-11-24).
- Node engine range for 3.95.0: `^22.23.5 || ^24.22.3 || >=26.13.1`.
- Adapter package names, admin component paths and deployment guidance can change in a minor; confirm against the installed version.
