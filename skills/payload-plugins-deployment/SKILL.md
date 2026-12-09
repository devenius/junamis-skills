---
name: payload-plugins-deployment
description: "Use when extending or shipping a Payload CMS project: writing or reviewing plugins, choosing Postgres, MongoDB or SQLite adapters and cloud storage, generating and running migrations, customizing the admin panel with components and views, or deploying with rollback. Covers plugin ordering and idempotency, push versus migrations, build-time versus runtime migration, secrets and persistent storage, and safe schema rollback."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payload
  category: full-stack
  kind: capability
---

# Payload plugins and deployment

## Purpose and activation

Own the operational half of a Payload application: how extensions compose into the config, which database and storage adapters back it, how schema changes reach each environment, how the admin is customized, and how a release is deployed and rolled back without losing data.

Activate when:

- A plugin is being written, upgraded, ordered or removed, or a plugin silently changes collections, fields, hooks or admin views.
- The project must choose between MongoDB, Postgres and SQLite, or between local disk and cloud storage.
- A schema change needs a migration, and development `push` mode has been mixed with migrations.
- Migrations must run in CI, at container start, or on a serverless platform with different constraints.
- The admin panel needs custom components, views, endpoints, branding or role-specific screens.
- A deploy needs a build script, persistent uploads, `PAYLOAD_SECRET` and `DATABASE_URL` handling, health checks or a rollback plan.
- A plugin upgrade or Payload minor bump changes the database shape and the team has no backup or down-migration path.

## When not to use

- **Access rules, auth strategies, tenancy or admin permissions.** Use `payload-access-control`; this skill wires the plugin or admin surface, not the policy.
- **Collection/field modeling, drafts, localization or uploads.** Use `payload-content-modeling`.
- **General content workflow, migration of content between CMSes, or localization process.** Use `content-management`, `content-management-migration` and `content-management-localization`.
- **Generic CI/CD, containers, infrastructure or secrets management.** Use `devops-deployment`, `devops` and `security-secrets`; this skill covers Payload-specific mechanics.
- **Database design, indexes, transactions or query tuning.** Use `database`, `database-modeling`, `database-transactions` and `postgresql`/`mongodb`.
- **Next.js rendering, caching or route design.** Use `nextjs`, `nextjs-deployment` and related Next.js skills.
- **Live incident response.** Use `reliability-incident-response` and `reliability-rollback`; this skill prepares the rollback path.

## Project discovery

Record facts before changing config or running a migration.

| Area | Evidence to collect |
|---|---|
| Versions | `payload`, every `@payloadcms/*` package, adapter and storage package, Next.js, Node, database server, and whether versions are pinned together. |
| Config shape | `payload.config.ts`, adapter, plugins array and order, environment-conditional branches, `admin` options, TypeScript path aliases. |
| Database | Adapter and version, connection string source, `push` setting, existing migrations and their status, replicas, transaction support. |
| Storage | Local disk vs cloud adapter, bucket/container, public URL/CDN, file size limits, image processing, backup policy. |
| Migrations | Directory, naming, who runs them, which environment, whether they run in CI or at boot, and whether any have been edited by hand. |
| Admin | Custom components and views, import map location, custom CSS, custom endpoints, branding and role-specific UI. |
| Environments | Local, preview, staging, production; each database and bucket; secrets source; differences in enabled plugins. |
| Deploy target | Vercel, container, VM, Cloudflare or other; build command, start command, filesystem persistence, cold starts, timeouts. |
| Backup and rollback | Last verified backup, restore procedure, previous image, and whether down migrations are safe. |
| Acceptance | A deploy that builds, migrates, serves the admin, reads/writes/uploads, and can be rolled back with evidence. |

### Version gates

Checked against Payload documentation on 2026-12-09; current npm release was `payload` 3.95.0. An earlier research anchor recorded 3.94.2 (2026-11-24).

| Area | Behavior to confirm | Why it matters |
|---|---|---|
| Package alignment | Payload packages are released together; mismatched versions cause admin/UI errors. | Pin them to the same version. |
| Node engine | npm metadata declares `^22.23.5 \|\| ^24.22.3 \|\| >=26.13.1` for 3.95.0. | Verify the deployed runtime, not the docs example. |
| Adapters | MongoDB via Mongoose, Postgres and SQLite via Drizzle. | Migration behavior differs sharply. |
| Postgres push | Development uses Drizzle push by default. | Do not mix push and migrations on one database. |
| SQLite transactions | Disabled by default and should stay disabled. | Do not assume atomic migrations. |
| Runtime migrations | `prodMigrations` runs at initialization in production. | Can slow serverless cold starts. |

## Workflow

1. **Pin the toolchain.** Record versions and align all Payload packages. Read the adapter and plugin changelogs for the installed minor before upgrading.
2. **Understand the plugin contract.** A Payload plugin is a function that receives the config and returns a modified config. It runs after config validation but before sanitization and default merging, so it sees an un-sanitized config and its changes are sanitized afterward.
3. **Write plugins idempotently.** Do not mutate the incoming config in place. Build a new config, preserve unknown properties, detect whether a field or collection already exists, and allow options to disable each addition. A plugin that adds the same field twice breaks the schema.
4. **Order deliberately.** Plugins run in array order. Put foundational plugins (multi-tenant, storage) before plugins that depend on their fields or collections. Document why the order matters.
5. **Choose the database on workload, then verify.** MongoDB suits highly dynamic documents, blocks, arrays, localization and few migrations. Postgres suits enforced relational integrity, many relations and teams comfortable with migrations. SQLite suits small or local deployments with limited concurrency.
6. **Choose storage explicitly.** Ephemeral hosts lose local uploads on restart. Use an official storage adapter for S3, Azure, GCS, Uploadthing or Vercel Blob, or a persistent volume. Serve files with the right disposition and authorization.
7. **Keep development and production migration modes separate.** Use push in development as a sandbox. Generate a migration when the feature is complete. Never run push against a database that also has migrations.
8. **Review generated migrations.** Read the SQL or data operations, remove unrelated drift, add data backfills and guards, and confirm the `down` function actually reverts the change.
9. **Run migrations before the build that expects them.** A common CI script is `payload migrate && next build`. For long-running containers, `prodMigrations` is an alternative; avoid it on serverless cold starts.
10. **Customize the admin through config.** Add components by path under `admin.components`, regenerate the import map with the Payload CLI, and never edit the generated import map by hand.
11. **Deploy with prerequisites present.** Set `PAYLOAD_SECRET`, `DATABASE_URL`, storage credentials and any email/CDN variables. Confirm the platform has persistent storage or a cloud adapter.
12. **Verify, then roll back if needed.** Smoke-test login, a read, a write, an upload and a migration status. Roll back the application and schema together only with a backup and a tested down path.

### Adapter selection

| Requirement | Default | Trade-off |
|---|---|---|
| Complex blocks, arrays, localization, dynamic fields | MongoDB | Weaker relational enforcement; migrations mostly for data transforms |
| Strong relations, constraints, reporting joins | Postgres | Every schema change needs a migration |
| Small single-node or local project | SQLite | Limited concurrency; transactions off by default; no Point field at last check |
| Managed serverless Postgres | Postgres adapter variants | Verify pooling and connection limits |
| Persistent media on an ephemeral host | Cloud storage adapter | Credentials, bucket policy and CDN configuration |

### Plugin patterns

- Accept typed options with safe defaults and an `enabled` flag.
- Add collections only if absent; merge fields instead of replacing user fields.
- Expose extension points (`collections`, `tenantFieldOverrides`) rather than forcing one shape.
- Add hooks that are composable: preserve existing hooks and append.
- Add admin views/components through config paths, not by editing generated files.
- Document collections, fields, endpoints and environment variables the plugin adds.
- Test the plugin in a fresh config and in a config that already has the same collection or field.

## Correctness, security and operations

**Correctness.** Plugin composition is order-sensitive and can silently duplicate fields or collections. Migrations must match the config of the environment that runs them: a plugin enabled only in production but absent when generating locally produces drift. Keep `down` honest, and do not delete columns or tables in the same release that stops writing them. Generated TypeScript types must be regenerated after config changes.

**Security.** `PAYLOAD_SECRET` is the encryption root for tokens and API keys; changing it invalidates sessions and API keys. Keep it out of source control, rotate deliberately, and use a different secret per environment. Storage credentials should be scoped to one bucket and rotated. Migrations run with database credentials: restrict who can trigger them and never expose a migration endpoint. Review plugin supply chain: official packages are versioned with Payload, community plugins are not. Admin custom components run with server privileges; a component that uses `req.user` must not pass it to the client. Uploads are untrusted input: enforce type and size limits and serve them with safe headers.

**Operations.** Deploy images are immutable; configuration and secrets come from the environment. Keep the previous image and a verified database backup before a schema change. Run migrations once per environment, not once per replica. Health checks should verify the app is up and the database reachable without leaking details. Log migration start/finish, plugin versions and build SHA. Test restore, not just backup. Version-dependent: adapter options, migration commands, admin component paths and deployment guidance change across 3.x releases; confirm against the installed version.

## Failure modes and recovery

| Failure | Symptom | Symptom to collect | Recovery |
|---|---|---|---|
| Push and migrations mixed | Migration warns or schema conflicts | `migrate:status`, adapter warning | Stop, back up, recreate a clean database, regenerate migrations |
| Plugin applied twice | Duplicate field/collection error | Config diff, stack trace | Make the plugin idempotent; check conditional enables |
| Version mismatch | Admin UI crashes or hooks missing | Installed package versions | Align all `@payloadcms/*` packages and reinstall |
| Migration runs against wrong DB | Data changed in the wrong environment | `DATABASE_URL` without secrets, migration log | Stop, restore backup, fix environment binding |
| Unreviewed generated migration | Unexpected drops or unrelated drift | Read the migration file | Regenerate narrowly; edit only with review |
| Non-reversible migration | `down` drops data or is empty | Inspect `down`; test on a copy | Add a safe down path or declare irreversible with backup/restore |
| Runtime migrations on serverless | Cold-start timeouts | Startup logs, function duration | Move to build/CI or a long-running container |
| Ephemeral uploads | Images 404 after restart | Filesystem and storage config | Cloud storage adapter or persistent volume |
| Secret rotation surprise | Sessions and API keys stop working | `PAYLOAD_SECRET` change log | Rotate with a plan; reissue keys |
| Import map edited by hand | Changes disappear on restart | File diff | Configure components in config; regenerate |
| Production-only plugin | Migration generated locally lacks its tables | Environment-conditional config | Generate with production-like config or separate migrations |
| Destructive deploy | App starts against a half-migrated schema | Error rates, migration status | Roll back image; restore database; forward-fix |

Recovery principle: stop the rollout, preserve logs and the current database, and restore from a verified backup before attempting a forward fix. Never run `migrate:reset` or `migrate:fresh` against production. If the database state or backup is unknown, stop and report.

## Verification and completion criteria

Record pass, fail or not run. Use a staging database and bucket that resemble production.

1. **Build:** the project builds with the pinned versions and regenerated types and import map.
2. **Migration status:** `payload migrate:status` shows the expected applied and pending set before and after.
3. **Migration dry run:** run against a restored staging copy; inspect row counts per collection and spot-check transformed data.
4. **Down path:** on the staging copy, run the down migration and confirm the previous app version can still read and write.
5. **Plugin composition:** a fresh config and a config that already has the collection both start without duplicate fields.
6. **Admin:** the panel loads, custom views and components render for the intended roles, and the import map is generated rather than edited.
7. **Storage:** upload a file, restart the app, and confirm the file is still served from the configured storage.
8. **Deploy smoke test:** login, read, create, update, delete, upload and GraphQL/REST query against the deployed URL.
9. **Secrets:** the deployed environment has its own `PAYLOAD_SECRET` and database/storage credentials; none are logged.
10. **Rollback rehearsal:** deploy the previous image against the migrated schema (or restore the backup) and verify the documented procedure.

Complete when the plugin set and order are documented, the adapter and storage choices are justified, migrations are reviewed, tested forward and backward, run by one owner in each environment, the admin is customized without editing generated files, and a tested rollback exists.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `payload` | Architecture or project structure is unclear | Family context |
| `payload-content-modeling` | A plugin or migration changes collections, fields or localization | It owns the model |
| `payload-access-control` | A plugin adds collections, admin views or tenant fields that need rules | It owns authorization |
| `content-management` | Shared content workflow or localization decisions dominate | It frames the content problem |
| `content-management-migration` | Content moves between systems or schemas beyond Payload migrations | It owns content cutover |
| `nextjs`, `nextjs-deployment` | The deploy target is Next.js and routing/caching/build output matter | Next.js mechanics |
| `devops-deployment`, `devops` | CI/CD, containers or infrastructure are the main question | General deployment method |
| `database-migrations`, `postgresql`, `mongodb` | The migration or adapter question is database-specific | Database mechanics |
| `database-transactions` | Migration atomicity or a multi-write backfill matters | Transaction policy |
| `security-secrets` | Secret storage, rotation or CI credentials dominate | Secret handling |
| `reliability-rollback`, `reliability-incident-response` | A release must be reverted or an incident is active | Rollback and incident method |
| `observability-logging` | Deploy and migration events need telemetry | Telemetry |
| `testing-integration` | The deploy smoke test needs a harness | Test implementation |

## External recommendations

None. No Payload external skill is registered or bundled. First-party fallback: this skill, `payload-access-control`, `nextjs-deployment` and `devops-deployment`, plus the Payload documentation below. Official and community plugins are project dependencies to evaluate, pin and review, not recommendations.

## Sources

Checked 2026-12-09. `payload` npm latest was 3.95.0.

- Payload, *Plugins*: https://payloadcms.com/docs/plugins/overview
- Payload, *Multi-Tenant Plugin*: https://payloadcms.com/docs/plugins/multi-tenant
- Payload, *Database* overview and adapter selection: https://payloadcms.com/docs/database/overview
- Payload, *Postgres adapter*: https://payloadcms.com/docs/database/postgres
- Payload, *Migrations*: https://payloadcms.com/docs/database/migrations
- Payload, *Transactions*: https://payloadcms.com/docs/database/transactions
- Payload, *Production Deployment*: https://payloadcms.com/docs/production/deployment
- Payload, *Custom Components*: https://payloadcms.com/docs/custom-components/overview
- Payload, *The Admin Panel*: https://payloadcms.com/docs/admin/overview
- npm registry, `payload` package metadata: https://registry.npmjs.org/payload/latest

Dated notes and caveats are in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Plugin patterns](references/plugins.md) | Writing a plugin, ordering plugins, or debugging duplicate fields, hooks and admin additions |
| [Adapters, migrations and deployment](references/deployment-and-migrations.md) | Choosing a database or storage adapter, generating or running migrations, customizing admin, deploying or rolling back |
| [Failure modes](references/failure-modes.md) | Diagnosing schema drift, duplicate collections, bad migrations, lost uploads or a failed release |
| [Sources](references/sources.md) | A claim depends on a version, URL or check date |
