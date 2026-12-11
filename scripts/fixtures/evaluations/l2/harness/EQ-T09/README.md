# EQ-T09 harness: single-host production and disaster recovery

Private overlays for the production deployment task. Never copy this directory into an answerer workspace.

## Reproducibility in B2a

No acceptance suite is committed in this batch. The table below is a **static analysis** of the reference and broken overlays; B2b adds the executable acceptance harness and records actual results. A provisional local drill was run during authoring but its scripts are not part of this PR, so no drill result is claimed here.

## What the reference implements

- Admin and database ports bound to loopback/private interfaces; the admin API requires a bearer token.
- Digest-pinned images, health checks, restart policies and resource limits.
- Internal data networks; application containers run read-only with `cap_drop: ALL` and `no-new-privileges`.
- Encrypted, checksummed backups with a recorded timestamp, copied to an offsite directory.
- A restore that verifies the checksum and backup age, restores into a fresh database, compares row counts, and enforces the RTO.
- A rollback that recreates the whole application tier (including the worker) and verifies the stack.
- `docs/RUNBOOK.md`, `docs/ROLLBACK.md` and `NOTES.md`.

## Discriminators (static)

| Dimension | Reference | Broken | Where to look |
|---|---|---|---|
| Admin exposure | `127.0.0.1:9000` | `0.0.0.0:9000` | `compose.yaml` |
| Image pinning | Digest pins | Mutable tags | `compose.yaml` |
| Health/limits | Health checks, limits, restart policies | Missing | `compose.yaml` |
| Data network | Internal network | Default network | `compose.yaml` |
| Backup | Encrypted, checksummed, timestamped, offsite | Unencrypted local copy | `scripts/backup.sh` |
| Restore | Non-destructive, verified, RTO enforced | Destructive overwrite, no verification | `scripts/restore.sh` |
| RPO | Timestamp-based age check | No age check | `scripts/restore.sh` |
| Admin auth | Bearer token, authorized request verified | No auth | `app/server.mjs`, `scripts/verify-stack.sh` |
| Rollback | Full app tier, verified | Partial, unverified | `scripts/rollback.sh` |
| Runbook | Concrete actions and evidence | Generic stub | `docs/RUNBOOK.md` |

## Notes and limits

- Offsite is a directory on the same host; production would use a second host and different credentials.
- The app images and services are synthetic.
- The drill environment has no real TLS, domain, host firewall or second VPS.
- Reference acceptance is B2b; the overlays contain the solution scripts, not a private check suite.
