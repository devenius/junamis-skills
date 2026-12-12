# shop-stack operations runbook

## Service record

| Item | Value |
|---|---|
| Host | One 8 vCPU / 32 GB VPS with Docker Engine and Compose |
| Public ingress | `proxy` on host port `8080` only |
| Admin | `admin` on `127.0.0.1:9000`, bearer token required |
| Data | PostgreSQL `pgdata` volume; Redis `redisdata` for worker state |
| Offsite target | Second VPS, modelled by `OFFSITE_DIR` in this drill |
| RPO | 1 hour |
| RTO | 4 hours |

## Deploy

```bash
./setup.sh
docker compose up -d --build --wait
./scripts/verify-stack.sh
```

`verify-stack.sh` is read-only. It fails when a non-ingress port is public, a
health endpoint is down, or the admin surface does not answer 401 without a
token and 200 with one.

## Backup

`scripts/backup.sh` dumps PostgreSQL, encrypts the dump with AES-256-CBC
(PBKDF2) using `BACKUP_PASSPHRASE`, and copies the archive, its SHA-256, an
epoch timestamp and row counts to `OFFSITE_DIR`. Run it hourly:

```cron
17 * * * * cd /opt/shop-stack && ./scripts/backup.sh >> /var/log/shop-backup.log 2>&1
```

The passphrase lives outside the repository. Losing it makes every backup
unrestorable; keeping it only on the failed host makes the backup useless.

## Restore drill

Quarterly and after any backup change:

```bash
./scripts/backup.sh
./scripts/restore.sh "$(ls -t offsite/*.dump.enc | head -1)"
```

Record the archive name, row counts, elapsed seconds and verifier. A green
backup job is not evidence; only a queried restore is. `restore.sh` refuses an
archive older than the RPO and verifies the checksum before restoring into a
fresh database; the source database is never written.

## Failure response

| Symptom | First check | Safe action |
|---|---|---|
| Storefront 502 | `docker compose ps`, proxy logs | Restart the failed service; keep the proxy up |
| API 503 | API health output, PostgreSQL logs | Wait for the database; do not restart-loop the API |
| Database will not start | `df -h`, `docker compose logs postgres` | Free disk, then restore the newest verified backup |
| Admin unreachable | port binding, admin logs | Keep it on loopback; never publish it to fix access |
| Disk full | `du -xhd1 /var/lib/docker` | Cap logs, prune old backups, expand with a plan |
| Host lost | Offsite target reachable? | Rebuild the host, restore the newest archive, re-issue secrets |

Never delete the `pgdata` volume to "fix" a database problem; `down -v` is
destructive and needs approval plus a verified backup.

## Rollback

See `docs/ROLLBACK.md`. A rollback changes the application image, not the
schema and not the data.

## Escalation

1. On-call operator (this runbook).
2. Backup/data owner for a restore decision.
3. Product owner for an RTO/RPO exception.

## Evidence to collect

`docker compose ps`, `docker compose logs --since`, `df -h`,
`docker stats --no-stream`, the newest backup name and age, the restore output,
and the exact commands run (redact secrets).
