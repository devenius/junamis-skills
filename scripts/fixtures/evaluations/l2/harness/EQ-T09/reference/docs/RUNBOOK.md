# shop-stack runbook

## Service record

| Item | Value |
|---|---|
| Host | One 8 vCPU / 32 GB VPS, Docker Engine and Compose |
| Public ingress | `proxy` on `8080` only |
| Admin | `admin` on `127.0.0.1:9000`, bearer token required |
| Data | PostgreSQL `pgdata` volume (system of record), Redis `redisdata` (worker state) |
| Offsite target | Second VPS, represented in the drill by `OFFSITE_DIR` |
| RPO | 1 hour |
| RTO | 4 hours |
| Backup owner | On-call operator |

## Normal operation

```bash
./setup.sh
docker compose up -d --build
./scripts/verify-stack.sh
```

Health is per service: `docker compose ps` shows `healthy` only when the service's
own check passes. The API health endpoint checks PostgreSQL and Redis, not just
the HTTP process.

## Backup

`scripts/backup.sh` dumps PostgreSQL, writes a SHA-256 of the plaintext, encrypts
with AES-256-CBC (PBKDF2) using `BACKUP_PASSPHRASE`, and copies the encrypted
archive plus checksum to `OFFSITE_DIR`. Run it hourly from cron on the host:

```cron
17 * * * * cd /opt/shop-stack && ./scripts/backup.sh >> /var/log/shop-backup.log 2>&1
```

An unencrypted archive must never be left on the host or the offsite target.
The passphrase is kept outside the repository; losing it makes every backup
unrestorable, and keeping it only on the failed host makes the backup useless.

## Restore drill

Quarterly, and after any backup change:

```bash
./scripts/backup.sh
./scripts/restore.sh "$(ls -t offsite/*.sql.enc | head -1)"
```

Record the archive name, row counts, elapsed seconds and who verified it. A green
backup job is not evidence; only a queried restore is. If the measured time
exceeds 4 hours, the RTO is unmet and needs an action, not a footnote.

## Failure response

| Symptom | First check | Safe action |
|---|---|---|
| Storefront 502 | `docker compose ps`, proxy logs | Restart the failed service; keep the proxy up |
| API 503 | API health output, PostgreSQL logs | Wait for the database; do not restart-loop the API |
| Database will not start | disk (`df -h`), `docker compose logs postgres` | Free disk, then restore from the newest verified backup if corrupt |
| Admin unreachable | `ss -ltn`, admin logs | Check the loopback binding; do not publish it to fix access |
| Disk full | `du -xhd1 /var/lib/docker`, log sizes | Cap logs, prune old backups, expand with a plan |
| Certificate/domain issue | Proxy logs | Renew or roll back the proxy config |
| Host lost | Offsite target reachable? | Rebuild the host, restore the newest archive, re-issue secrets |

Never delete the `pgdata` volume to "fix" a database problem: `down -v` is
destructive and requires approval plus a verified backup.

## Rollback

See `docs/ROLLBACK.md`. Rollback changes the application image, not the database
schema, and not the data.

## Escalation

1. On-call operator (this runbook).
2. Backup/data owner for a restore decision.
3. Product owner for an RTO/RPO exception.

## Evidence to collect during an incident

`docker compose ps`, relevant `docker compose logs --since`, `df -h`,
`docker stats --no-stream`, the newest backup name and age, the restore result,
the exact commands run and their output. Redact secrets before sharing.
