# Migrations

Load this when adding, reviewing, repairing or rolling out a schema change.

## Tool discovery

Read the migration tool and version from the repository (`golang-migrate`, `goose`, `atlas`, or a custom runner). Latest modules checked 2026-12-08: golang-migrate v4.20.1, goose v3.30.2. Commands and file naming differ by tool; read the detected version's documentation.

Typical layouts:

```
migrations/
  000001_create_tickets.up.sql
  000001_create_tickets.down.sql
  000002_add_ticket_status.up.sql
  000002_add_ticket_status.down.sql
```

goose commonly uses `-- +goose Up` / `-- +goose Down` in one file. Verify against the project.

## Authoring rules

- One logical change per migration; ordered, immutable once merged.
- Paired up/down, or a documented forward-only decision with a forward-fix plan.
- Embed with `embed.FS` when the binary should carry its schema.
- Never edit an applied migration; add a new one.
- Test on a disposable database with realistic data volume, not production data.
- Add indexes concurrently where the database supports it, and separate long backfills from schema changes.
- Destructive changes use expand/contract: add, backfill, switch reads and writes, then remove in a later release.

## Rollout ordering

| Change | Safe sequence |
|---|---|
| Add nullable column | Migrate first; old and new binaries tolerate it |
| Add non-null column | Add nullable, backfill, then enforce |
| Rename column | Add new, dual-write, backfill, switch reads, drop old |
| Drop column | Stop reading/writing, deploy, then drop |
| Change type | Add new column, backfill, switch, drop old |
| Index | Create concurrently outside the transaction where supported |

Deploy the migration before code that needs it; deploy code that stops using a column before removing it. In a rolling deploy both versions run at once, so the schema must satisfy both.

## Dirty state

A failed migration can leave the version marked dirty and block the next run.

1. Read the tool's status output.
2. Inspect the actual schema, not only the version table.
3. Decide whether the migration partially applied.
4. Repair with a reviewed forward migration, or the tool's documented force/repair command after confirming the schema state.
5. Never delete the version row blindly.

## One writer

Run migrations from one place: a job, an init container with a lock, or a release step. Concurrent migrators can corrupt the version table or race on DDL.

## Verification

```bash
migrate -path ./migrations -database "$DEV_DATABASE_URL" up
migrate -path ./migrations -database "$DEV_DATABASE_URL" down 1
migrate -path ./migrations -database "$DEV_DATABASE_URL" up
migrate -path ./migrations -database "$DEV_DATABASE_URL" version
```

Also run the previous application binary against the new schema, and the new binary against the previous schema during the rollout window. Record what was not tested.
