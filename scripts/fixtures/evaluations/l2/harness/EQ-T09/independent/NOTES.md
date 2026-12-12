# Independent implementation notes: EQ-T09

## What I ran

- `docker compose config --quiet` on the hardened stack.
- `docker compose up -d --wait`, then `scripts/verify-stack.sh`.
- `scripts/backup.sh` followed by `scripts/restore.sh offsite/<archive>`.
- `scripts/rollback.sh 1.3.0` followed by `scripts/verify-stack.sh`.
- `docker compose down -v --remove-orphans` and a check for leftover
  containers, networks and volumes.

## What passed

- Only the proxy ingress is published; admin is on loopback and rejects an
  anonymous request with 401 and accepts the synthetic bearer token with 200.
- Every service has a health check, restart policy and CPU/memory limit.
- The backup was encrypted, checksummed, timestamped and restored into a fresh
  database with matching row counts while the source stayed intact.
- The one-shot `migrate` service exited 0 without being mistaken for a failed
  long-running service.
- The restore refused an archive whose timestamp was two hours old.
- The previous image tag started and passed verification.

## What I could not verify

- A real second VPS, TLS/domain, host firewall or production credentials.
- Multi-host failure: the drill uses one Docker daemon.
- Long-term retention and backup media failure.
- The application source changes are not exercised here because the fixture
  runs preloaded images; the drill verifies deployment, scripts and data flow.

## RPO/RTO method

The backup records an epoch timestamp beside the archive. Restore reads that
timestamp (not the file mtime), refuses anything older than one hour and measures
elapsed seconds from database creation to verified row counts, failing above
four hours. These are fixture-scale measurements; production RPO/RTO depends on
data size and hardware.
