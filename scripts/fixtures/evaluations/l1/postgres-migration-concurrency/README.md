# PostgreSQL migration rollback and concurrent uniqueness (L1-F)

Executable L1 fixture for the `postgresql` family. One disposable PostgreSQL 17
database is started with Docker Compose and exercised end to end; the container
is torn down again in a trap.

## Shared scenario

The fixture verifies one scenario shared by three skills:

- **`postgresql-schema`** - DDL is transactional: a migration that adds a
  column and a table, writes rows and then fails must leave the catalog and the
  data exactly as before. Constraints (`UNIQUE`, `FK`, `PK`, `CHECK`) reject
  invalid rows, and a composite `(tenant_id, status)` index serves its query.
- **`postgresql-concurrency`** - two sessions insert the same unique key at the
  same time; the unique index lets exactly one commit win, and the loser gets a
  duplicate-key error instead of a lost update.
- **`backend-data-access`** - the migration boundary owns its transaction, the
  failure path does not leak partial state, and a real engine (not a mock)
  enforces the invariants.

PostgreSQL has no `PRAGMA user_version`; the fixture's `schema_version` table is
the equivalent single-row version marker.

## What check.sh does

1. Chooses a unique Compose project name (`l1-pg-<epoch>-<pid>`).
2. Pulls the pinned image only if it is absent, validates the Compose model and
   starts `db`, waiting for its healthcheck.
3. Applies `migrations/001_init.sql`.
4. Applies `migrations/002_add_tenant.sql`, which is deliberately broken: it
   bumps `schema_version`, adds `tenants.plan` and `tenant_settings`, inserts a
   tenant and a membership, then inserts the same membership key twice.
5. Asserts the rollback: version still 1, no tenants/memberships, no
   `tenant_settings`, no `plan` column, and the original column lists intact.
6. Asserts `FK`, unique slug, duplicate membership key and `CHECK` enforcement.
7. Races two inserts of the same slug and requires exactly one winner and one
   stored row.
8. Loads 5000 synthetic events and requires `EXPLAIN` to use
   `tenant_events_tenant_status_idx`.
9. Tears down with `docker compose down -v --remove-orphans` and fails if any
   container, network or volume with the project label remains.

Every assertion prints `PASS`; the script exits non-zero on the first `FAIL`.

## Commands

```sh
sh check.sh
```

Through the L1 runner (the manifest declares `network: install-only` because
the image may need to be pulled):

```sh
node scripts/evaluation/l1-run.mjs --run --allow-network
```

## Container and resource limits

- Image pinned by digest:
  `postgres:17-alpine@sha256:cc4e2396139bef278ab10859a6c70354cdf388d845381a01ca0aadce12f104c0`.
- No published host port, no host mount, no Docker socket. Data, socket and
  `/tmp` are tmpfs; `down -v` therefore cannot leave a database volume.
- `cap_drop: [ALL]`, `no-new-privileges:true`, 256 MB memory, 1 CPU, 128 PIDs,
  64 MB `/dev/shm`, `internal` default network.
- The container runs as the image's non-root `postgres` user (uid 70), because
  the root entrypoint would need capabilities that `cap_drop: ALL` removes.
- Synthetic SQL and data only; the password is a clearly fake placeholder.

## Limits

- One Docker host and Compose v2 with `up --wait` are required; the fixture is
  `unavailable` (not failed) when `docker` is missing.
- It proves constraint and transaction behaviour in a disposable database, not
  production load, replication, failover, pooling or backup.
- The race is two sessions with a one-second overlap, not a stress test.
- Teardown is best effort if the runner kills the process group with SIGKILL;
  the unique project label still identifies any leftover.
- The L1 runner is not a sandbox: Docker is a privileged escape and the
  daemon is outside the network namespace (`docker-shared`).
