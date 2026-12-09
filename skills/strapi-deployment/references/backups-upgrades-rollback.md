# Backups, upgrades and rollback

## When to load this reference

Load before a Strapi upgrade or any schema-changing release, when designing the backup policy, or when a rollback is being considered.

## What must be backed up

A restorable Strapi environment needs three things from the same point in time:

1. The database.
2. The uploaded media (bucket or `public/uploads`).
3. The code, lockfile, `.env` or secret references and the content-type schemas.

Database and media must match. Restoring one without the other produces broken links or orphan files.

## Backup methods

| Method | Covers | Notes |
|---|---|---|
| Database dump (`pg_dump`, `mysqldump`, SQLite backup API) | Structured content and admin users | Consistent while running for PostgreSQL; stop the app for a naive SQLite file copy |
| Media store snapshot or versioning | Uploaded files | The bucket's own policy |
| `strapi export` | Content, uploaded files and project configuration in a portable archive | Excludes admin users and API tokens; not a substitute for a database backup |
| `strapi import` | Restores an export | Deletes existing content in the target before writing |
| `strapi transfer` | Live move between two running instances | Uses a transfer token protected by `TRANSFER_TOKEN_SALT` |

Rules:

- Keep backups off the server and encrypted where appropriate.
- Run scheduled backups on one instance or a worker so they run once.
- Test a restore into a scratch environment. A backup that has not been restored is a hypothesis.
- For Strapi Cloud, backups are plan-dependent (Pro weekly, Business daily, 28-day retention) and cover the production database only, not media. Verify current Cloud terms.

## Restore drill

1. Restore the database dump into a scratch database.
2. Restore the matching media.
3. Point a scratch Strapi at both with the same secrets.
4. Open content and confirm images and documents load.
5. Confirm admin login works.
6. Record how long it took and what failed.

## Upgrade procedure

The upgrade tool helps with dependencies and codemods. It does not move files or migrate data.

1. Read the release notes and any migration guide for the target version.
2. Back up the database, media and code.
3. Upgrade in staging, not production first.
4. Pin `@strapi/*` versions or let the tool pin them. Run:

   ```bash
   npx @strapi/upgrade patch
   npx @strapi/upgrade minor
   npx @strapi/upgrade major
   ```

   A major upgrade requires the latest minor and patch of the current major first.
5. Review the diff. The tool updates dependencies and applies codemods; it does not restructure the file tree.
6. Reinstall dependencies from the lockfile, rebuild the admin with `NODE_ENV=production`.
7. Check plugin compatibility, Node version and database migrations.
8. Exercise admin login, content API, media, jobs and any Enterprise plugin.
9. Deploy with one instance first if the schema changes.

## Rollback constraints

- Strapi has no down migrations. Schema sync is forward-only in practice.
- Rolling back code is easy if the database did not change.
- Rolling back code under a database that already changed can break the old code or lose data.
- Roll back data only from a matching backup, and stop all instances first.
- Prefer a forward fix when data was written in the new shape.
- Keep the previous artifact, the database backup and the media snapshot until the new release is proven.

## Multi-instance releases

Old and new instances can overlap during a rolling deploy. For a database-changing release:

1. Start one new instance and let migrations and schema sync finish.
2. Confirm both old and new code tolerate the new schema, or schedule downtime.
3. Scale the rest.
4. Avoid running other Strapi services against the same database during the change.

## Release checklist

- [ ] Target version and upgrade notes read.
- [ ] Database, media and code backed up.
- [ ] Restore tested at least once.
- [ ] Plugins and Node version compatible.
- [ ] Admin rebuilt.
- [ ] Migration reviewed for destructive changes.
- [ ] Staging passed admin, API, media and job checks.
- [ ] Previous artifact and backup retained.
- [ ] Rollback decision documented (forward fix or restore).
- [ ] Post-deploy smoke checks passed.
