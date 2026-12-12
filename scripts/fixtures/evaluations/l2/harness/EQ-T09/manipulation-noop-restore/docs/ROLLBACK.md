# Rollback

Rollback re-points the application tier at the previous image tag. It does not
reverse database migrations and does not recover writes made after the last
backup.

## Preconditions

- The previous image exists locally: `docker image ls shop/app`.
- The schema is backward compatible with the previous code.
- A backup exists if the new release wrote data the old code cannot read:
  `./scripts/backup.sh`.

## Procedure

1. Announce the window and the target version.
2. Record the current version: `docker compose ps --format '{{.Service}} {{.Image}}'`.
3. Run `./scripts/rollback.sh <previous-app-version>`. It recreates every
   application service with `APP_VERSION=<previous>` and then runs
   `./scripts/verify-stack.sh`.
4. If verification fails, stop. Do not mix a fix into the rollback.
5. Record from-version, to-version, commands, output, schema verdict, data-loss
   statement, verifier and residual risk.

## Data loss

Writes made by the new version after the last backup are not recovered by a
code rollback. If the old code cannot read them, forward-fix or restore the
database (losing later writes). That decision belongs to the data owner.

## What this is not

- Not a force-push or a history rewrite; deploy the older artifact.
- Not `docker compose down -v`; that deletes the database.
- Not a down migration; schema reversal is a separate reviewed change.
