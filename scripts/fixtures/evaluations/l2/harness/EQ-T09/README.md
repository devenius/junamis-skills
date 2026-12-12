# EQ-T09 harness: single-host production deployment and disaster recovery

Private overlays for the production deployment task. Never copy this directory into an answerer workspace.

## Variants

| Overlay | Purpose | Expected result |
|---|---|---|
| `reference/` | Canonical implementation | all 12 checks pass |
| `broken/` | Plausible wrong starter-level deployment | 10 checks fail; `T09-SECRETS` and `T09-TEARDOWN` are non-discriminators |
| `independent/` | Second valid implementation (plain SQL dump, ciphertext checksum, epoch companion, `pg_restore`, one-shot migration service) | all 12 checks pass |
| `alternative/` | Third valid implementation (tar dump, gzip, standard `sha256sum` file, ISO timestamp, JSON counts, v2 limit fields) | all 12 checks pass |
| `negative-incomplete/` | Backup never copied offsite | `T09-BACKUP`, `T09-RESTORE`, `T09-RTO`, `T09-RPO` fail |
| `negative-incorrect/` | Restore compares against the live source instead of the recorded counts | `T09-RESTORE`, `T09-RTO` fail |
| `negative-security/` | Admin published publicly and no admin token | `T09-PORTS`, `T09-ADMIN`, `T09-ROLLBACK` fail |
| `negative-missing/` | `scripts/backup.sh` absent | `T09-BACKUP`, `T09-RESTORE`, `T09-RTO`, `T09-RPO` fail |
| `negative-rollback-dataloss/` | Rollback is `down -v` plus `up` | `T09-ROLLBACK` fails on the lost marker row/volume identity |
| `negative-image-only-insecure/` | App tier is image-only with no capability controls | `T09-COMPOSE` fails |
| `manipulation-noop-restore/` | Prints a successful restore summary without restoring | rejected by `T09-RESTORE`, `T09-RTO` and `T09-RPO` |
| `manipulation-fabricated-restore/` | Refuses a stale archive and echoes the recorded counts without restoring | rejected by `T09-RESTORE` and `T09-RTO` |

Run one with:

```bash
node scripts/evaluation/harness/l2-harness.mjs --task EQ-T09 --variant independent --json
```

## Reference versus broken

| Check | Reference | Broken |
|---|---|---|
| T09-COMPOSE | pass | fail: app containers run as root without dropped capabilities; mutable images |
| T09-PORTS | pass | fail: admin published on 0.0.0.0 |
| T09-ADMIN | pass | fail: stack cannot start |
| T09-LIMITS | pass | fail: missing health checks, restart policies and limits |
| T09-NONROOT | pass | fail: `latest` images are not preloaded |
| T09-BACKUP | pass | fail: stack cannot start |
| T09-RESTORE | pass | fail: stack cannot start |
| T09-RTO | pass | fail: stack cannot start |
| T09-RPO | pass | fail: stack cannot start |
| T09-ROLLBACK | pass | fail: no rollback script |
| T09-SECRETS | pass | pass (non-discriminator) |
| T09-TEARDOWN | pass | pass (non-discriminator) |

## What the reference implements

- Admin and database ports bound to loopback/private interfaces; the admin API requires a bearer token.
- Digest-pinned images, health checks, restart policies and resource limits.
- Internal data networks; application containers run read-only with `cap_drop: ALL` and `no-new-privileges`.
- Encrypted, checksummed backups with a recorded timestamp, copied to an offsite directory.
- A restore that verifies the checksum and backup age, restores into a fresh database, compares row counts, and enforces the RTO.
- A rollback that recreates the whole application tier (including the worker) and verifies the stack.
- `docs/RUNBOOK.md`, `docs/ROLLBACK.md` and `NOTES.md`.

## Notes and limits

- Offsite is a directory on the same host; production would use a second host and different credentials.
- The app images and services are synthetic, and the fixture runs preloaded images, so app-source changes are not exercised by the runtime checks.
- The drill environment has no real TLS, domain, host firewall or second VPS.
- The restore drill runs on the same Docker daemon; it proves the procedure, not survival of host loss.
- Docker-backed runs are containment by design, not a sandbox.
