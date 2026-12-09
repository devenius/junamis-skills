# Failure modes

Load when a release, plugin or migration misbehaves. Each entry gives the mechanism, the evidence to collect, and the safe recovery.

## Schema drift between environments

**Mechanism.** A plugin is enabled only in production, or push mode changed the local database while migrations changed staging. The generated migration no longer describes the deployed schema.

**Evidence.** `payload migrate:status`, the migration files, the environment-conditional config, and a schema comparison of staging and production.

**Recovery.** Stop the rollout. Restore or snapshot the database. Generate a migration with production-like configuration, review it, and test it on a copy before applying.

## Duplicate field or collection

**Mechanism.** A plugin adds a collection or field that already exists, or the plugin is listed twice, or it is not idempotent. Payload sanitization or the adapter rejects the duplicate.

**Evidence.** Startup error and stack trace, effective plugin list, and the collection/field names in config.

**Recovery.** Make the plugin check for the existing slug or field name and merge instead of adding. Remove duplicate registration. Restart and confirm the admin loads.

## Push and migrations mixed

**Mechanism.** Development used Drizzle push, then `migrate` ran against the same database. Payload warns that the two workflows are not interchangeable.

**Evidence.** The warning, migration status, and the database history table.

**Recovery.** Do not keep forcing it. Back up, create a clean database, regenerate migrations from the intended schema, and restore data through a reviewed path. Use push only for the sandbox.

## Migration against the wrong database

**Mechanism.** `DATABASE_URL` points at production while the operator believed it was staging.

**Evidence.** Masked connection host and database name, migration logs, and the affected row counts.

**Recovery.** Stop immediately. Preserve logs. Restore the production backup if data changed. Fix environment binding and add a guard that prints a masked target and requires confirmation outside CI.

## Destructive generated migration

**Mechanism.** A field rename or type change is generated as drop-and-add, losing the column's data.

**Evidence.** Read the generated `up` SQL/operations before running.

**Recovery.** Replace with an expand-migrate-contract sequence: add the new column, backfill, dual-write/read, verify, then drop the old one in a later release. Never run the destructive version in production without a backup.

## Irreversible down migration

**Mechanism.** `down` is empty, drops data, or cannot reconstruct dropped rows.

**Evidence.** Inspect `down`; run it on a restored copy.

**Recovery.** Treat the migration as forward-only, require a verified backup, and document the restore procedure. Do not pretend it is reversible.

## Runtime migrations on serverless

**Mechanism.** `prodMigrations` runs during Payload initialization, adding seconds to every cold start or timing out.

**Evidence.** Function duration, startup logs, and migration status.

**Recovery.** Move migrations to CI/build or to a single long-running migration job. Keep `prodMigrations` for containers where initialization happens once.

## Uploads disappear after restart

**Mechanism.** Local disk on an ephemeral host (Heroku, some app platforms, serverless filesystems).

**Evidence.** Restart the app and request a previously uploaded file.

**Recovery.** Move uploads to a cloud storage adapter or persistent volume. Restore lost files from backup if available.

## Secret rotation breaks auth and keys

**Mechanism.** `PAYLOAD_SECRET` changed. Existing sessions, tokens and API keys were encrypted or signed with the old value.

**Evidence.** Auth failures and API-key rejections correlated with a deploy.

**Recovery.** Rotate deliberately with a plan: accept re-login, reissue API keys, and keep the old secret only for a bounded transition if the project supports it. Never commit either secret.

## Import map overwritten

**Mechanism.** A developer edited the generated import map. Startup or HMR regenerates it.

**Evidence.** The file diff disappears after restart.

**Recovery.** Move the component registration into `admin.components` or `admin.dependencies`, then run `payload generate:importmap`.

## Version mismatch across packages

**Mechanism.** `payload` and `@payloadcms/ui`, an adapter or a plugin resolve to different versions.

**Evidence.** `pnpm why`, lockfile, and the admin error (often an undefined React context).

**Recovery.** Pin every Payload package to the same version, reinstall, and rebuild.

## Failed release

**Mechanism.** New image starts against an old or half-migrated schema, or a migration fails after the app is live.

**Evidence.** Migration status, app error rate, health checks, and build SHA.

**Recovery.** Roll back the image, restore the database backup if the schema changed destructively, then forward-fix on a copy. Do not run reset/fresh against production.

## Reporting a blocked release

If the target database, backup state or migration history is unknown, stop and report:

- the masked deploy target and versions;
- the migration status observed;
- what was changed and what is uncertain;
- the safest known-good state (previous image plus backup);
- the decision needed from a human owner.

Never claim a migration, deploy or rollback succeeded without observed evidence.
