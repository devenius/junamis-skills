# Rollback

Rollback re-points the application tier at the previous image tag. It does not
reverse database migrations and does not recover writes.

## Preconditions

- The previous image still exists locally or in the registry
  (`docker image ls shop/app`).
- The database schema is backward compatible with the previous code. This stack
  only adds tables, so the check is: does the old code ignore new tables?
- A backup exists if the new version wrote data the old version cannot read:
  `./scripts/backup.sh`.

## Procedure

1. Announce the window and the version.
2. Confirm the current version: `docker compose ps --format '{{.Service}} {{.Image}}'`.
3. Run:

   ```bash
   ./scripts/rollback.sh 1.3.0
   ```

   This runs `APP_VERSION=1.3.0 docker compose up -d --no-deps --force-recreate`
   for `api storefront admin proxy`, then `./scripts/verify-stack.sh`.
4. If verification fails, stop. Do not mix a fix into the rollback. Restore the
   previous configuration or restore data from backup with approval.
5. Record: from-version, to-version, commands, output, schema verdict, data-loss
   statement, verifier and residual risk.

## Data loss

Writes made by the new version after the last backup are not recovered by a code
rollback. If the old code cannot read them, either forward-fix or restore the
database (losing later writes). That choice belongs to the data owner.

## What this is not

- Not `git reset` or a force-push; deploy the older artifact.
- Not `docker compose down -v`; that deletes the database.
- Not a down migration; schema reversal is a separate reviewed change.
