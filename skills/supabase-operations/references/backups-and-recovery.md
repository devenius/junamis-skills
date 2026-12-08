# Backups and recovery

## What exists

| Backup | Availability | Retention | Granularity |
|---|---|---|---|
| Daily physical/logical | Pro, Team, Enterprise | 7 / 14 / 30 days by plan | Daily |
| Point-in-Time Recovery | Add-on on Pro+ | Configured recovery period | Seconds, RPO in minutes |
| Manual logical dump | Any project, via CLI | You own it | At dump time |

Free projects are documented as needing regular `supabase db dump` exports and off-site copies.

## What a database backup does not contain

- Storage objects. The database holds only metadata; restoring does not bring back deleted files.
- Passwords for custom roles. Reset them after a restore.
- Anything changed after the restore point.

## Taking a logical dump

```bash
supabase db dump -f supabase/backup/schema.sql --remote
supabase db dump --data-only -f supabase/backup/data.sql --remote
```

A default dump excludes data and custom roles. `--schema`, `--role-only`, `--data-only`, `--use-copy` and `--exclude` change what is captured. Before restoring into a new project, consider revoking default privileges so the restore does not grant more than the original.

## PITR

- Enabled in the dashboard for Pro+ as an add-on.
- Uses physical backups plus WAL archiving; WAL is documented as uploaded at a short interval, with a worst-case RPO measured in minutes.
- Enabling PITR is documented as replacing daily backups.
- The latest recovery point can lag when the database is idle; that still reflects the current state if no transactions occurred.

## Restore rules

1. Decide whether the current data must be preserved. If yes, restore to a new or cloned project first.
2. Expect downtime that grows with database size; the project is inaccessible during restore.
3. Drop subscriptions and replication slots before restoring, except the Realtime slot, which is handled.
4. Reset custom role passwords and re-grant anything the backup did not carry.
5. Reconcile Storage objects separately.
6. Verify application health, then retire the old project deliberately.

## Drill

A backup is unproven until restored. Restore to a disposable project, run a smoke test, record the time taken and the gaps, then delete the drill project. Never drill over production.

## Destructive delete

Deleting a project permanently removes its data and its backups, including backups stored in S3. There is no undo.
