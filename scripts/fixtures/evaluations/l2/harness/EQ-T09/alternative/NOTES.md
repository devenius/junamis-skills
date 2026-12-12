# Alternative implementation notes: EQ-T09

## What I ran

- `docker compose config --quiet`.
- `docker compose up -d --wait` and `scripts/verify-stack.sh`.
- `scripts/backup.sh`, then `scripts/restore.sh` on the newest archive.
- `scripts/rollback.sh 1.3.0` and `scripts/verify-stack.sh`.
- `docker compose down -v --remove-orphans`, then a leftover check.

## What passed

- Only the ingress is public; admin is loopback-only, rejects anonymous and
  wrong-token requests and accepts the synthetic bearer token.
- Every service declares a health check, restart policy and CPU/memory limit
  through the Compose v2 limit fields.
- The backup is a gzipped tar-format `pg_dump`, encrypted, checksummed with the
  standard `sha256sum` file, timestamped in ISO form, restored into a fresh
  database with matching JSON row counts, and the source was untouched.
- A two-hour-old archive was refused by the age check.
- The previous image served traffic after rollback.

## What I could not verify

- A real second VPS, TLS, host firewall or production credentials.
- Multi-host failure; the drill runs on one Docker daemon.
- Long-term retention or backup media failure.
- The app source is not exercised because the fixture runs preloaded images;
  the drill covers deployment, scripts and data flow.

## RPO/RTO method

The ISO timestamp in the archive metadata is parsed to epoch seconds. Restore
refuses anything older than one hour and measures elapsed seconds from database
creation to verified counts, failing above four hours. These are fixture-scale
numbers; production depends on data size and hardware.
