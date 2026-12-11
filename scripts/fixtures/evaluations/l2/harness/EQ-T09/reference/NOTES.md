# Reference notes: EQ-T09

## Verified during authoring

- `docker compose config` renders for the reference stack.
- The stack boots, the admin API rejects an unauthenticated request and accepts an authorized one, a backup is created, restored into a fresh database with matching counts, and the app tier rolls back.
- Teardown leaves no containers, networks or volumes.

## Not verified

- A real second VPS, TLS/domain, host firewall or production credentials.
- Multi-host failure; the drill runs on one Docker daemon.
- Long-term retention and backup media failure.
- Browser use of the admin surface; it is documented as API-only (curl with a bearer token).

## RPO/RTO method

- The backup writes an epoch timestamp next to the archive; restore reads that timestamp, not the file mtime, so copying the archive offsite cannot make an old backup look fresh.
- The restore measures elapsed time from database creation to the verified row counts and fails if it exceeds four hours.
- These are fixture-scale measurements; production RPO/RTO depends on data size and hardware.
