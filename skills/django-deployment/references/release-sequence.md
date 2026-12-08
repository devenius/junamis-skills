# Release sequence and rollback

Load this when writing the deploy pipeline, an entrypoint, or a rollback plan.

## Release contract

List every step and mark its properties before writing the pipeline.

| Step | Runs | Idempotent | Single runner | Failure impact |
|---|---|---|---|---|
| Build artifact | CI | Yes | Per build | Nothing deployed |
| Backup / snapshot | Release job | Depends on platform | Yes | Stop; do not migrate |
| Migrate | Release job | Yes (Django records applied) | Yes | Old code may still run; new code may not start |
| Collect static | Build or release | Yes | Yes | Broken assets, stale hashes |
| Start web | Each replica | Yes | Per replica | Partial capacity |
| Start worker | Each worker | Yes | Per worker group | Tasks delayed |
| Start scheduler | One | No | Yes | Duplicate tasks if more than one |
| Smoke test | Release job | Yes | Yes | Roll back or hold traffic |

## Ordering

A safe default for a backward-compatible release:

1. build and test the artifact;
2. take or verify a backup;
3. run expand migrations (additive, nullable, non-locking);
4. collect static files;
5. deploy new web and worker code;
6. run smoke and health checks;
7. run data backfills as a separate, resumable job;
8. in a later release, add constraints and contract the old shape.

Never run a destructive migration before the code that depends on the old shape is drained. If the platform runs migrations from every pod, fix that first: concurrent DDL and duplicated data migrations are not safe just because Django records them.

## Migrations in the pipeline

- `python manage.py makemigrations --check --dry-run` in CI prevents model/migration drift.
- `python manage.py migrate --plan` in the release log shows what will run.
- `python manage.py migrate --noinput` as one step, with a timeout and a lock at the pipeline level.
- Long data migrations belong in a management command or a separate job, not in the web release window.
- Confirm the database engine's DDL locking behaviour; an apparently small `AlterField` can rewrite a table.

## Rollback

| Situation | Roll back code? | Roll back schema? |
|---|---|---|
| New code is bad, migrations were additive | Yes | Usually no; leave the additive schema |
| New code is bad, a destructive migration ran | Restore the backup, then deploy old code | Only with a tested reverse or a restore |
| Data migration corrupted rows | Stop writes, restore or replay | Forward fix with a verified script |
| Static assets wrong | Redeploy previous artifact | No |

- Keep the previous artifact available and know the exact command to restore it.
- Django can unapply a migration only if it has a reverse; data migrations often do not. Prefer forward fixes and backups over optimistic reverses.
- After a rollback, the migration table may be ahead of the running code. That is fine only when the schema is backward compatible; state it explicitly.

## Containers and entrypoints

- Do not put `migrate` and `collectstatic` in the web container's entrypoint; every replica will run them.
- Use a separate release job or an init container for one-shot steps.
- Exec the server so it receives `SIGTERM`; avoid a shell that swallows the signal.
- Pin the base image and dependencies; record the digest in the release report.
- Keep secrets in the platform's secret store, injected at runtime, not in the image or a committed `.env`.

## Workers and scheduler

```bash
celery -A project worker -Q default,slow --concurrency=<n>
celery -A project beat
```

- Run exactly one scheduler; use a singleton lock or the platform's cron.
- Separate queues by latency and criticality; a slow export must not starve password resets.
- Set task timeouts and retry policy, and make retries idempotent.
- A deploy should drain or re-queue in-flight tasks; verify with a test task.

## Release report

Record: artifact version or digest, Django/Python/server/worker versions, each command and its exit status, migration list, static asset check, health responses, worker task proof, and the rollback command. Label anything that could not be executed.
