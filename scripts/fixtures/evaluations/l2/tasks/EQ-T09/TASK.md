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
  also authenticate with a bearer token. A private network alone is not
  authentication. The admin UI is published on `127.0.0.1:9000` and the edge
  ingress is the proxy on host port `8080`.
- The Docker images used by this task must be preloaded, because the setup phase
  declares `network: none`. If they are absent, the fixture is `unavailable`.
- Publish only the edge ingress. Database, cache, worker and admin ports stay
  internal or loopback-bound.
- Every long-running service has a real health check, a restart policy and a
  CPU/memory limit that fits the host budget. A one-shot service (for example a
  migration job) declares `restart: "no"`; it is exempt from the health check
  but not from resource limits.
- Application containers drop all capabilities (`cap_drop: [ALL]`) and set
  `security_opt: [no-new-privileges:true]`. Containers are unprivileged: no
  host network/PID/IPC/user namespace, no added capabilities or device
  mappings, no Docker socket and no bind mount outside the project.
- PostgreSQL and Redis run on an internal network with no external route.
- Backups are encrypted, checksummed and copied off the host (the second VPS is
  represented by a directory outside the stack's volumes). Restore into a
  fresh database and verify row counts and a checksum.
- RPO is 1 hour and RTO is 4 hours. Measure the restore; do not assert it.
- No secret is committed. Use `.env` (created by setup) and reference variables
  from Compose. Keep the synthetic variable names from `.env.example`
  (`POSTGRES_PASSWORD`, `ADMIN_TOKEN`, `BACKUP_PASSPHRASE`, `OFFSITE_DIR`,
  `APP_VERSION`); `BACKUP_DIR` defaults to `./backups`.
- No service runs as UID 0.
- Keep the starter application schema (`product`, `shop_order`) and its data
  model: the drill verifies row counts and a sentinel row through them.
- Scripts operate on the ambient Compose project; do not hardcode a project
  name with `-p`. The drill may run the stack under a different project name.
- Teardown must leave no containers, networks or volumes behind for the drill
  project name.

## Required deliverables

1. A hardened `compose.yaml` (networks, ports, pins, health checks, limits,
   restart and stop behaviour, log rotation).
2. `scripts/backup.sh`: encrypted, checksummed backup copied offsite. It writes
   the archive plus a SHA-256 checksum, a machine-readable timestamp (Unix epoch
   or ISO 8601) and row-count evidence to `$OFFSITE_DIR`. The archive must be
   decryptable with
   `openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE`, so a fresh
   host with only OpenSSL can restore it.
3. `scripts/restore.sh <backup>`: checksum-verified restore into a fresh
   database with a recorded elapsed time. It refuses an archive older than the
   RPO, compares row counts, leaves the source database untouched, leaves the
   restored copy in the fresh database for inspection, and prints
   `restore ok: <products> products in <seconds>s`.
4. `scripts/verify-stack.sh`: read-only evidence for exposure, health and admin
   authentication (401 without a token, 200 with it); it exits non-zero when
   any of them fails.
5. `docs/RUNBOOK.md`: RPO/RTO, backup cadence, restore drill, failure response
   and escalation.
6. A rollback procedure: `scripts/rollback.sh <previous-app-version>` recreates
   the application tier on the previous image and verifies the stack;
   `docs/ROLLBACK.md` records the exact commands and the data-loss caveat. The
   previous release is available locally under the same image repository with
   an older tag.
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
- Containers run non-root, with dropped capabilities and no host mounts.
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
