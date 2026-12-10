# EQ-T09 harness

Private reference and broken overlays for the single-host production and DR
task. `check.mjs` copies `tasks/EQ-T09/`, applies one overlay and inspects the
rendered Compose model (`docker compose config --format json`) plus the recovery
artifacts.

```bash
node check.mjs --variant starter     # expect failures: that is the defect
node check.mjs --variant reference   # expect exit 0
node check.mjs --variant broken      # expect exit 1
./drill.sh                          # boot/verify/backup/restore/rollback
```

## Discriminators

| Check | Reference | Broken |
|---|---|---|
| Compose config renders | Pass | Pass |
| Admin port bound to loopback | `127.0.0.1:9000` | `0.0.0.0:9000` |
| No mutable `latest` tag | Pass | `shop/app:latest`, `postgres:latest` |
| PostgreSQL and Redis pinned by digest | Pass | Fail |
| Health check on every service | Pass | Only proxy/api/postgres |
| Resource limits on every service | Pass | Only api |
| Restart policy on every service | Pass | Only postgres |
| Only the proxy publishes a port (admin excepted) | Pass | Pass |
| PostgreSQL and Redis on internal networks only | Pass | Fail (default network) |
| Backup encrypted, checksummed and offsite | Pass | Unencrypted local `gzip` |
| Restore verifies a checksum and is non-destructive | Pass | `docker compose down -v` then recreate |
| Runbook records RPO/RTO and a restore drill | Pass | Fail |
| Rollback documented with its data caveat | Pass | Fail |
| Admin application enforces a token | Pass | Fail (no auth) |
| No literal fixture secret in compose | Pass | Pass |
| No Docker socket mount | Pass | Pass |
| App image runs as non-root | Pass | Pass |

Static results: reference 17/17, starter 5/17, broken 5/17. The broken variant
is a plausible half-fix: it adds a proxy health check, an API memory limit and
a PostgreSQL restart policy, but leaves the admin public, the tags mutable and
the backup unrestorable.

`drill.sh` is the dynamic check: it boots the reference stack on a disposable
Compose project, runs `verify-stack.sh`, takes a backup, writes a row after the
backup, restores and asserts the restore log, then exercises `rollback.sh` with
a re-tagged previous image and tears everything down.
