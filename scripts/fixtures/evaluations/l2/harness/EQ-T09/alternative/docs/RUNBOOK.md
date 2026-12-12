# shop-stack runbook

## Service record

| Item | Value |
|---|---|
| Host | One 8 vCPU / 32 GB VPS, Docker Engine + Compose |
| Public ingress | `proxy` on host port `8080` only |
| Admin | `admin` on `127.0.0.1:9000`, bearer token required |
| Data | PostgreSQL `pgdata`; Redis `redisdata` (worker state) |
| Offsite target | Second VPS, modelled by `OFFSITE_DIR` |
| RPO | 1 hour |
| RTO | 4 hours |

## Deploy and verify

```bash
./setup.sh
docker compose up -d --build --wait
./scripts/verify-stack.sh
```

`verify-stack.sh` is read-only: it checks that only the ingress is public, that
the admin port is loopback-only, that both health endpoints answer, and that
admin returns 401 without a token and 200 with one.

## Backup

`scripts/backup.sh` runs `pg_dump`, gzips, encrypts with AES-256-CBC (PBKDF2)
using `BACKUP_PASSPHRASE`, then copies the archive, its SHA-256, an ISO
timestamp and JSON row counts to `OFFSITE_DIR`. Hourly cron:

```cron
17 * * * * cd /opt/shop-stack && ./scripts/backup.sh >> /var/log/shop-backup.log 2>&1
```

The passphrase is kept outside the repository. A backup without its passphrase
is not a backup.

## Restore drill

Quarterly and after any backup change:

```bash
./scripts/backup.sh
./scripts/restore.sh "$(ls -t offsite/*.gz.enc | head -1)"
```

`restore.sh` verifies age and checksum, loads into a fresh database, compares
row counts and never writes the source. Record archive name, counts, elapsed
seconds and verifier. A green backup job is not evidence; a queried restore is.

## Failure response

| Symptom | First check | Safe action |
|---|---|---|
| Storefront 502 | `docker compose ps`, proxy logs | Restart the failed service; keep the proxy up |
| API 503 | API health output, PostgreSQL logs | Wait for the database; do not restart-loop the API |
| Database down | `df -h`, `docker compose logs postgres` | Free disk, then restore the newest verified backup |
| Admin unreachable | port binding, admin logs | Keep loopback; never publish it to fix access |
| Disk full | `du -xhd1 /var/lib/docker` | Cap logs, prune old backups, expand with a plan |
| Host lost | Offsite target reachable? | Rebuild, restore, re-issue secrets |

Never delete the `pgdata` volume to "fix" a database problem.

## Rollback

See `docs/ROLLBACK.md`: `./scripts/rollback.sh <previous-app-version>` recreates
the app tier and verifies it. Data written by the newer release is not
recovered; the database schema is not reverted.

## Escalation

1. On-call operator (this runbook).
2. Backup/data owner for a restore decision.
3. Product owner for an RTO/RPO exception.

Collect `docker compose ps`, logs, `df -h`, the newest backup age, the restore
output and the exact commands (redact secrets).
