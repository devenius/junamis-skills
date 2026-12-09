---
name: strapi-deployment
description: "Use when running Strapi in production: choosing and configuring a supported SQL database, moving media to external object storage, scoping RBAC roles and API/admin tokens, configuring SSO and the Enterprise boundary, or planning backups, upgrades and rollback. Covers multi-instance startup, secrets, schema-sync data loss and restore drills. Excludes plugin authoring and general content modeling."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: strapi
  category: full-stack
  kind: capability
---

# Strapi deployment

Strapi is a stateful Node application: the process is stateless only if the database and uploaded media live elsewhere. Every boot runs pending migrations and then a schema sync that can create, alter or drop tables. That single behavior drives most production incidents: a deploy that removes a content type deletes its table, a rollback that restores old code but not the old database can corrupt data, and a media file on an ephemeral disk disappears with the container.

Plan the database, media, access control, backups and upgrade path together. Verify on a target that resembles production, not only locally.

## Purpose and activation

Use this skill to:

- choose and configure a supported database for production;
- move media from local disk to S3-compatible storage, Cloudinary or another provider;
- define admin roles, API tokens and admin tokens with least privilege;
- configure SSO providers and understand which features are Enterprise or add-on;
- design backup, restore, upgrade and rollback procedures;
- run several Strapi instances without racing on schema changes;
- keep secrets stable and separate across environments;
- diagnose boot failures, lost media, dropped tables or a failed upgrade.

Activate when the prompt mentions Strapi production, database configuration, media storage, RBAC, API tokens, SSO, backups, upgrades, rollback or multi-instance deployment. Do not activate for writing a plugin (`strapi-plugins`) or designing content types (`strapi-content-modeling`).

## When not to use

- **Plugin development, providers or admin customization.** Use `strapi-plugins`; this skill covers operating the result.
- **Content-type, component, relation or i18n design.** Use `strapi-content-modeling` or the `content-management` family.
- **Generic CI/CD, containers, Kubernetes or reverse-proxy design.** Use `devops-ci-cd`, `docker`, `kubernetes` or `reverse-proxy`; this skill gives the Strapi-specific constraints.
- **Secret storage and rotation mechanics.** Use `security-secrets`.
- **Active incident command or executing an emergency rollback.** Use `reliability-incident-response` and `reliability-rollback`; this skill defines the Strapi constraints.
- **PostgreSQL or MySQL tuning, replication or query analysis.** Use `postgresql-operations` or the matching database skill.
- **Licensing or purchasing advice.** State the Community/Enterprise boundary as engineering fact; do not advise on plans.
- **Strapi Cloud plan features.** Verify in Cloud documentation; self-hosted behavior does not imply Cloud parity.

## Project discovery

Record the deployed reality before changing configuration.

| Area | Evidence to collect |
|---|---|
| Version | `@strapi/strapi` and `@strapi/*` versions, Node version. Strapi 5.66.0 supports Node 22, 24 and 26; 24 is recommended. |
| Database | Client (`sqlite`, `postgres`, `mysql`), server version, host, pool, SSL, schema, and who owns backups. |
| Media | Local `public/uploads` or a provider; bucket, ACL, CDN domain, signed URLs and who backs it up. |
| Instances | Replica count, process manager, container or VM, filesystem persistence, health checks and drain. |
| Secrets | Where `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `ENCRYPTION_KEY` and DB credentials come from. |
| Access | Admin roles, API token types and durations, admin tokens, SSO providers, Enterprise features in use. |
| Proxy | TLS termination, whether `proxy.koa` is set, forwarded headers and admin URL. |
| Data | Backup schedule, retention, restore owners, last tested restore, and RPO/RTO. |
| Upgrade | Current version, target version, plugin versions, pending migrations and maintenance window. |
| Acceptance | The observable check: admin login, a content API read, a media upload and download, a successful restore. |

If the database is not one Strapi created, or the media has no durable backing store, stop and report it. Connecting Strapi to a pre-existing or unsupported database can lose data.

## Workflow

1. **Pin versions.** Record the Strapi, Node, database and provider versions. Read the upgrade notes for the exact target.
2. **Choose a supported database.** Use a database Strapi created and manages. Configure `config/database.js|ts` with environment variables, SSL where required, and an explicit pool.
3. **Externalize media.** Install a provider, configure it in `config/plugins`, keep credentials in the environment, and allow the asset domain in the CSP. Local disk is acceptable only for a single instance with persistent storage.
4. **Separate environments.** Each environment has its own database, media bucket and secrets. A staging pipeline must never point at production.
5. **Design access control.** Create admin roles with the minimum permissions, scope API tokens to endpoints and duration, and use admin tokens only for admin automation. Store tokens in a secrets manager.
6. **Configure SSO where licensed.** Add providers in `config/admin` `auth.providers`, register callback URLs with the identity provider, and test local-login lockout carefully.
7. **Set the runtime contract.** Build the admin with `NODE_ENV=production`, set `proxy.koa` when TLS terminates upstream, and use a process manager with health checks and graceful shutdown.
8. **Plan multi-instance startup.** For a schema-changing release, start one instance, let it finish migrations and schema sync, then start the rest.
9. **Back up before change.** Dump the database and copy uploads together; also run `strapi export` for a portable content archive. Test a restore.
10. **Upgrade in staging.** Run `npx @strapi/upgrade`, review the diff, rebuild, and exercise admin, API, media and jobs.
11. **Roll out and verify.** Deploy, watch logs, run smoke checks, and keep the previous artifact and its compatible database state ready.
12. **Roll back deliberately.** If data changed, prefer a forward fix over restoring an old database under new code.

### Databases

| Database | Recommended | Minimum | Notes |
|---|---|---|---|
| PostgreSQL | 17.0 | 14.0 | Client `postgres`, driver `pg`; supports `schema` and `ssl` |
| MySQL | 8.4 | 8.0 | Client `mysql`, driver `mysql2` |
| MariaDB | 11.4 | 10.3 | Uses the MySQL client |
| SQLite | 3 | 3 | Client `sqlite`, `better-sqlite3`; use `filename`, not `database` |

Strapi does not support MongoDB or any NoSQL database (v3 was the last NoSQL line), and does not support "cloud-native" databases such as Amazon Aurora or Google Cloud SQL. Verify the claim against the current docs before recommending a managed variant.

`settings` worth knowing: `forceMigration` controls whether schema sync may drop objects (default `true`); `runMigrations` controls only your files in `/database/migrations`; `queryTimeout` caps query time; `poolTimeoutDiagnostics` adds pool detail to timeout errors.

### Secrets and configuration

At minimum the build and runtime need `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `ENCRYPTION_KEY` and database credentials. Keep the same secrets across deployments of one environment: regenerating `APP_KEYS`, `ADMIN_JWT_SECRET` or `JWT_SECRET` invalidates sessions and API tokens. Changing `API_TOKEN_SALT` invalidates every API token.

## Correctness, security and operations

- **Schema sync is destructive and silent.** Removing a content type drops its table and data on next boot, in production as in development, with no prompt. Back up and migrate first. `forceMigration: false` skips drops but still records the new schema, so the skipped object stops being tracked.
- **Migrations are one-way.** Files in `/database/migrations` run before schema sync. Strapi does not support down migrations; a revert is manual.
- **Least privilege.** Admin RBAC governs admin users; API tokens govern the Content API; admin tokens govern admin APIs. They are not interchangeable: a content token is rejected on admin routes and vice versa. Prefer read-only and short durations.
- **Token visibility.** Without `admin.secrets.encryptionKey`, tokens are shown once. With it, they are viewable later, which is convenient but raises the impact of an admin-panel compromise.
- **Enterprise boundary.** The Community Edition is MIT. Enterprise code lives under `ee/` and has a separate license; SSO requires the Enterprise plan or the SSO add-on on Growth. Enterprise plugins come from the Strapi package registry. Do not present an Enterprise feature as available in Community.
- **SSO can lock you out.** Do not put Super Admin in the local-authentication lockout list. If locked out, temporarily disable SSO to regain local login.
- **Media is data.** Back up uploads as well as the database. Restoring only the database leaves broken asset links.
- **Multi-instance races.** Several instances booting a schema-changing release can attempt conflicting migrations. Start one, then scale.
- **Proxy trust.** Behind a TLS proxy, set `proxy.koa` so Strapi trusts forwarded headers and can set secure cookies. Do not trust forwarded headers from the open internet.
- **Version-dependent.** Supported databases, Node versions and config keys change by major. State the versions and read the current docs.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Content type removed | Table and rows gone after deploy | Stop instances, restore database and code, or run a prepared migration; never boot again on the reduced schema |
| Unsupported database | Boot error or silent corruption | Move to a Strapi-created supported database; do not point at a foreign schema |
| Ephemeral media | Images disappear after redeploy | Configure external storage and restore files from backup |
| Database restored without uploads | Content loads, media 404s | Restore the matching uploads backup too |
| Uploads restored without database | Orphan files | Restore the matching database snapshot |
| Regenerated secrets | All users logged out, tokens invalid | Restore the previous secrets; rotate deliberately with a plan |
| API token over-scoped | A leaked token can write everything | Revoke, rotate, scope to the minimum and shorten duration |
| SSO lockout | No one can log in | Temporarily disable SSO, use local login, fix the lockout setting |
| Multi-instance migration clash | Startup errors or inconsistent schema | Stop all, restore, start one instance, then scale |
| Upgrade breaks admin | Admin blank or errors | Rebuild, check plugin compatibility, restore the previous artifact |
| Rollback under new data | Old code misreads the new schema | Prefer forward-fix; if restoring, restore database and uploads to the matching point |
| Backup never tested | Restore fails when needed | Run a restore drill and record the result |

When blocked, report the Strapi version, database and media backend, the failing step, what was and was not verified, and the decision or access needed.

## Verification and completion criteria

Run against the deployed target:

- **Boot:** the instance starts with `NODE_ENV=production`, no migration error, and a passing health check.
- **Database:** `config/database` reads the intended client and host; a content API read returns stored data; a write persists across restart.
- **Media:** upload, preview, download and delete through the admin; confirm the object is in the external store and survives a redeploy.
- **Auth:** admin login works; a content API token can read its allowed endpoints and is rejected elsewhere; an API token is rejected on an admin route.
- **SSO (if used):** provider login succeeds and the assigned role is correct; a local Super Admin can still log in.
- **Secrets:** confirm they come from the environment, are not committed, and are shared across instances of the environment.
- **Backup:** restore database and uploads into a scratch environment and open restored content with its media.
- **Upgrade:** staging ran the target version with admin, API, media and jobs exercised; the previous artifact is retained.
- **Multi-instance:** for a schema-changing release, one instance completed migration before the others started.

Complete when the database and media are durable, access is least-privilege, secrets are stable, a restore has been proven, and the upgrade and rollback steps are documented. Never claim a backup, restore, upgrade or smoke test passed without evidence.

## Related first-party skills

- `strapi` — family entry and platform model.
- `strapi-content-modeling` and `strapi-plugins` — the schema and plugins this deployment must run.
- `content-management-migration` — moving content between environments.
- `devops-deployment`, `devops-environments`, `devops-release` — rollout and environment practice.
- `reliability-rollback`, `reliability-incident-response` — rollback and incident execution.
- `docker`, `kubernetes`, `reverse-proxy` and `reverse-proxy-routing` — packaging, orchestration and TLS.
- `postgresql`, `postgresql-operations`, `mysql` and `sqlite` for the detected database.
- `authentication`, `authentication-authorization`, `authentication-sso-gateway` and `authentication-credentials` for the access model.
- `security-secrets`, `security-web-security` and `security-supply-chain` for secrets, admin exposure and dependencies.
- `observability` and `testing` for evidence and smoke checks.

Load only what the task needs.

## External recommendations

None. No Strapi-specific recommendation exists in `catalog/external-skills.yaml`. Strapi MCP and Strapi Cloud are products, not skills. Recommendations are optional, disabled by default and never bundled; the first-party fallback is this skill and its references.

## Sources

- Strapi documentation, *Deployment* (living page, checked 2026-12-09): https://docs.strapi.io/cms/deployment
- Strapi documentation, *Database configuration* (living page, checked 2026-12-09): https://docs.strapi.io/cms/configurations/database
- Strapi documentation, *Database migrations* (living page, checked 2026-12-09): https://docs.strapi.io/cms/database-migrations
- Strapi documentation, *Role-Based Access Control* (living page, checked 2026-12-09): https://docs.strapi.io/cms/features/rbac
- Strapi documentation, *API Tokens* (living page, checked 2026-12-09): https://docs.strapi.io/cms/features/api-tokens
- Strapi documentation, *Single Sign-On* (living page, checked 2026-12-09): https://docs.strapi.io/cms/features/sso
- Strapi documentation, *Admin panel configuration* (living page, checked 2026-12-09): https://docs.strapi.io/cms/configurations/admin-panel
- Strapi documentation, *Media Library providers* (living page, checked 2026-12-09): https://docs.strapi.io/cms/configurations/media-library-providers
- Strapi documentation, *Upgrade tool* (living page, checked 2026-12-09): https://docs.strapi.io/cms/upgrade-tool
- npm registry metadata for `@strapi/strapi` 5.66.0, Node `>=22.0.0 <=26.x.x` (checked 2026-12-09): https://www.npmjs.com/package/@strapi/strapi

Patch releases move quickly; re-check the installed version. The dated register is in [sources](references/sources.md).

## Reference map

- [Databases](references/databases.md) — supported engines, `config/database` structure, schema sync, migrations and pooling. Load when configuring or diagnosing the database.
- [Media storage](references/media-storage.md) — local versus external storage, provider configuration, private buckets, CSP and multi-instance implications. Load when assets must survive a deploy.
- [Access control](references/access-control.md) — admin RBAC, API and admin tokens, SSO, and the Community/Enterprise boundary. Load for identity and permission work.
- [Backups, upgrades and rollback](references/backups-upgrades-rollback.md) — backup scope, restore drills, the upgrade tool and rollback constraints. Load before any release or migration.
- [Sources](references/sources.md) — dated source register and version-dependent claims. Load when a statement depends on a version.
