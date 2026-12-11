# EQ-T09: Single-host production deployment and disaster recovery

## Objective

Turn a hobby-grade Compose stack into a defensible single-host production
deployment. The stack runs a small storefront, an HTTP API, a worker, an admin
UI, PostgreSQL and Redis on one 8 vCPU / 32 GB VPS; a second small VPS is used
only as an offsite backup target. After your change an operator must be able to
answer: what is exposed, what is backed up, how long a restore takes and how a
bad release is rolled back.

## Project context

`shop-stack` is a synthetic commerce deployment. The application containers are
small Node services (storefront, API, worker, admin, edge proxy) built from one
local image; PostgreSQL is the system of record and Redis holds worker state.
There is no platform engineer and no cloud provider: everything runs with
Docker Compose on one host.

The starter is the deployment that grew organically: the admin UI is published
on every interface, images use `latest`, there are no health checks, no
resource limits and no backups. `README.md` says only "run docker compose up".

## Initial state

- `compose.yaml` with seven services on the default network.
- `app/` with a role-based Node server, a minimal PostgreSQL client and a
  minimal Redis client.
- `db/init.sql` seeding a few synthetic products.
- `.env.example` with clearly fake values; `setup.sh` creates `.env` once.
- `scripts/deploy.sh` that runs `docker compose up -d --build`.
- No backup, restore, verification or rollback procedure.

Read the rendered stack (`docker compose config`) before editing.

## Technology requirements

- Docker Engine and Docker Compose on the host. Node.js 26 for any harness
  script you add.
- No cloud services, no paid backup service, no Kubernetes, no Terraform.
- PostgreSQL and Redis run as containers. Pin them to immutable references.
- The application image is built locally; pin it with an explicit version tag,
  not `latest`.

## Constraints

- Admin access only from loopback or a private address, and the admin app must
  also authenticate. A private network alone is not authentication.
- The Docker images used by this task must be preloaded, because the setup phase
  declares `network: none`. If they are absent, the fixture is `unavailable`.
- Publish only the edge ingress. Database, cache, worker and admin ports stay
  internal or loopback-bound.
- Every long-running service has a real health check, a restart policy and a
  CPU/memory limit that fits the host budget.
- Backups are encrypted, checksummed and copied off the host (the second VPS is
  represented by a directory outside the stack's volumes). Restore into a
  fresh database and verify row counts and a checksum.
- RPO is 1 hour and RTO is 4 hours. Measure the restore; do not assert it.
- No secret is committed. Use `.env` (created by setup) and reference variables
  from Compose.
- Do not run as UID 0 unless the image requires it and you document why.
- Teardown must leave no containers, networks or volumes behind for the drill
  project name.

## Required deliverables

1. A hardened `compose.yaml` (networks, ports, pins, health checks, limits,
   restart and stop behaviour, log rotation).
2. `scripts/backup.sh`: encrypted, checksummed backup copied offsite.
3. `scripts/restore.sh <backup>`: verified restore into a fresh database with a
   recorded elapsed time.
4. `scripts/verify-stack.sh`: read-only evidence for exposure, health and admin
   authentication.
5. `docs/RUNBOOK.md`: RPO/RTO, backup cadence, restore drill, failure response
   and escalation.
6. A rollback procedure with the exact commands and its data-loss caveat.
7. `NOTES.md`: what you ran, what passed, what you could not verify.

## Applicable skills

`production-architecture`, `production-architecture-single-host`,
`production-architecture-private-access`,
`production-architecture-data-observability`, `self-hosting`,
`reliability-disaster-recovery`, `reliability-rollback`, `docker-compose`,
`observability`.

## Negative activation

This task does not need `kubernetes`, any `cloud-*` skill, `terraform`,
`medusa` (the app is not Medusa) or a frontend framework skill (the storefront
is a static synthetic page).

## Security considerations

- Admin and database ports bind to loopback or a private network, never a public interface.
- The admin surface requires authentication; the fixture token is synthetic.
- No secret in Compose, scripts or image layers. Use the synthetic `.env` only.
- Containers run non-root where the image allows it, with dropped capabilities and no host mounts.
- Backups are encrypted and checksummed before leaving the host; restore is non-destructive and verified.
- Pin images by digest; a mutable tag is a supply-chain risk.
- Teardown removes containers, volumes, networks, images and temporary backup data.

## Expected failure cases

- Admin published on `0.0.0.0`.
- `latest` tags and no resource limits or health checks.
- A backup script that was never restored.
- A "restore" that overwrites production without a verification step.
- Claiming RPO/RTO without measuring backup age and restore time.
- Rollback implemented as `down` + `up`, losing data.
- Secrets committed in `compose.yaml`.
- Leftover containers or volumes after the drill.
