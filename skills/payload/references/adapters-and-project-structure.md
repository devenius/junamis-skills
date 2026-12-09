# Adapters and project structure

## Database adapters

Payload is database-agnostic. The adapter translates Payload documents into the database and is the only part that knows the engine. Exactly one adapter is active per project.

| Adapter | Engine and driver | Prefer when |
|---|---|---|
| `@payloadcms/db-mongodb` | MongoDB via Mongoose | Many dynamic fields, arrays/blocks, heavy localization, or you want the document shape to mirror the config. |
| `@payloadcms/db-postgres` | PostgreSQL via Drizzle | You need database-enforced consistency, many relationships, or your team already operates Postgres. |
| `@payloadcms/db-sqlite` | SQLite via Drizzle | Small deployments, local development, edge or single-file storage. `Point` is not supported yet. |
| `@payloadcms/db-vercel-postgres` | Vercel-hosted Postgres via Drizzle | The project is deployed on Vercel and uses its Postgres offering. |

Configure it in `payload.config.ts`:

```ts
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'

export default buildConfig({
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL },
  }),
  // ...
})
```

The adapter is a separate dependency; install it alongside `payload`.

### Consequences to design for

- **Migrations.** Relational adapters use explicit migrations. Commit them, review the SQL, and run them before deploying code that expects the new schema. MongoDB does not require DDL migrations but still needs data migrations for changed shapes.
- **Transactions.** Postgres and MongoDB with replica sets use transactions by default. SQLite transactions are disabled by default and should stay disabled; passing `req` preserves context but does not create atomicity when transactions are off.
- **Indexes.** Define indexes deliberately (`indexes`, `unique`, `forceSelect`). MongoDB and SQL adapters differ in how nested uniqueness is enforced; a `unique: true` inside a block is a collection-wide index, not per document.
- **Query performance.** Deep relationships and large arrays behave differently per engine. Measure the real query on the real adapter before optimizing.

## Project layout

A Payload project is a Next.js app with a Payload config. A maintainable layout separates config from content definitions:

```
src/
  app/
    (payload)/          # admin, api, graphql routes
    (frontend)/         # your pages
  collections/
    Posts.ts
    Media.ts
    Users.ts
  globals/
    Header.ts
    Settings.ts
  blocks/
    Hero.ts
    Quote.ts
  fields/
    slug.ts
    seo.ts
  access/
    authenticated.ts
  hooks/
    revalidate.ts
  migrations/           # relational adapters
  payload.config.ts
  payload-types.ts      # generated, do not edit
```

- Keep each collection, global and block in its own file and import it into the config. This makes them reusable and reviewable.
- Export typed configs: `CollectionConfig`, `GlobalConfig`, `Block`, `Field`.
- Generated artifacts (`payload-types.ts`, the admin import map) are build outputs. Regenerate them; never hand-edit.
- Keep access functions and hooks in named modules when they are shared.

## Storage and uploads

- Local disk (`staticDir`) is the default. In serverless or multi-instance deployments, local disk is ephemeral or not shared; use a storage plugin or adapter backed by object storage.
- `disableLocalStorage: true` is appropriate when an external store owns the file, but the admin thumbnail then needs `adminThumbnail`.
- Keep content and media in the same backup and restore plan. A database dump without the media store is not a restore.
- Enforce `mimeTypes`, size limits and the collection's `read` access; uploaded files are served through Payload.

## Jobs and scheduled work

- Autosave and scheduled publish can depend on Payload's jobs queue. If no job runner is configured, scheduled publish/unpublish never executes.
- Long-running hook work should be queued rather than blocking the request; see `payload-content-modeling` and `bullmq-jobs` when an external queue is used.
- Verify a scheduled job by observing it run, not by seeing the schedule saved.

## Environment and configuration

- Keep secrets in environment variables; never commit them.
- Validate environment variables at startup so a missing database URL fails loudly.
- Separate local, preview and production databases. Never point a preview at production.
- Record the Node version against the package's declared engines and the deployment target's supported runtime.
