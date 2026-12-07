---
id: prisma-operations
status: planned
kind: capability
category: data-persistence
family: prisma
title: "Use Prisma ORM with reliable database practices: connection pooling, deployment, client lifecycle and version compatibility"
updated: 2026-12-07
---

# `prisma-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Prisma at runtime and across releases: connection pooling and pool math, serverless versus long-lived processes, `PrismaClient` instantiation and shutdown, external poolers, engine/driver-adapter configuration, build/deploy artifacts, observability, error codes and version upgrades. This capability answers "will this Prisma client behave correctly at the deployed concurrency and survive an upgrade?" It does not own schema design, query shape or migration content.

The distinctive risk is multiplicative: each process or function instance creates a client and a pool, and Prisma sits in front of a database with its own connection limit. Correct local behavior can still exhaust the database in production.

## Activation boundary

- Positive: size a Prisma connection pool, deploy to serverless/Lambda/Vercel/containers, or add PgBouncer/Prisma Accelerate.
- Positive: diagnose "too many connections", pool timeout, cold-start latency or a client that leaks across hot reloads.
- Positive: upgrade Prisma across a major version, change engine type/driver adapters, or align `prisma`/`@prisma/client`.
- Positive: add query metrics, tracing, graceful shutdown or health checks around Prisma.
- Negative: a slow query caused by N+1 or missing index — that is `prisma-queries`/`database`.
- Negative: a migration or drift — that is `prisma-migrations`.
- Negative: general container orchestration or platform deployment with no Prisma-specific concern — that is `devops-deployment`.

## Topics to author

- **Client lifecycle:** module-level singleton, `globalThis` reuse in development/hot reload, avoiding per-request construction, `$connect`/`$disconnect`, shutdown hooks and test isolation.
- **Connection pool:** `connection_limit`, `pool_timeout`, `socket_timeout`, pool per client/process, database `max_connections`, and pool math across replicas, containers and serverless concurrency.
- **Serverless:** scale-to-zero, per-invocation clients, concurrency limits, connection storms, Prisma Accelerate/Data Proxy or external poolers, and the difference between long-lived and ephemeral runtimes.
- **External pooling:** PgBouncer transaction/session mode, prepared-statement limitations with some driver adapters, `pgbouncer=true`-style URL options (verify current syntax), and what breaks when pooling mode changes.
- **Engine and adapters:** query engine binary versus library engine versus driver adapters, platform/binary targets, bundling, cold starts and version-specific defaults.
- **Build and deploy:** `prisma generate` in CI/build, generated client artifact, schema file availability, environment variables, read-only filesystems, and migration job separation.
- **Observability:** query logging levels, slow-query capture, Prisma metrics/OpenTelemetry integration where available, pool saturation, error codes and tracing across the ORM boundary.
- **Error handling:** Prisma error code families (`P1xxx` connection/configuration, `P2xxx` query/constraint), retryable versus terminal errors, mapping to API responses without leaking SQL.
- **Version compatibility:** `prisma` and `@prisma/client` version alignment, Node/TypeScript requirements, major upgrade guides, preview features, deprecations and engine changes.
- **Read replicas / multi-region:** support and caveats for routing reads, replication lag and consistency expectations.
- **Capacity verification:** load test with representative concurrency, measure pool wait and database connections, and establish alerts.

## Likely workflow

1. **Discover the topology.** Runtime type (long-lived, container, serverless), instance/concurrency count, database connection limit, existing pooler, Prisma version, engine/adapter and current pool settings.
2. **Do the pool math.** `max connections ≈ instances × concurrency × connection_limit`; include migrations, admin tools and other services. Leave headroom; never assume one app owns the database.
3. **Fix client lifecycle.** Create one client per process (with a dev hot-reload guard), close on shutdown, and do not construct clients inside request handlers.
4. **Choose the pooling strategy.** Long-lived processes can use a modest Prisma pool; high-concurrency serverless usually needs an external pooler or Accelerate. Verify transaction-mode limitations against the queries used.
5. **Make generation and deployment deterministic.** Generate in the build, pin versions, ship the generated client, and run migrations as a separate controlled job.
6. **Instrument before tuning.** Capture pool wait, query latency, error codes and connection counts. Correlate with database-side connection and lock metrics.
7. **Verify under load.** Run a representative concurrency test, confirm no pool timeouts or connection exhaustion, and test graceful shutdown and a database failover/reconnect.
8. **Plan upgrades.** Read the upgrade guide, check Node/TS/driver compatibility and preview features, upgrade `prisma` and `@prisma/client` together, regenerate, run migrations checks and smoke tests, and define rollback.
9. **Report.** State the pool equation, observed limits, version matrix, evidence and untested platform behavior.

## Failure modes and safety

- One client per request or per function invocation, creating unbounded pools and connection storms.
- Hot reload in development leaking clients until the database refuses connections.
- Pool sized per instance without multiplying by replica/container/serverless concurrency.
- PgBouncer transaction mode with prepared statements or session-level features that Prisma/driver assumes.
- Missing `prisma generate` in the deployment build, or a generated client from a different schema version.
- Mismatched `prisma` CLI and `@prisma/client` versions, producing subtle or loud runtime failures.
- No graceful shutdown, leaving connections until the database times them out.
- Retrying pool timeouts or connection errors without backoff, worsening saturation.
- Running migrations from every app replica at boot.
- Blocking the event loop with a synchronous driver or CPU-heavy work around queries.
- Treating engine/driver-adapter changes as transparent; binary targets, bundling and cold starts change.
- Upgrading a major version without reading the guide or testing preview-feature removal.
- Logging full SQL with parameters, leaking personal data or secrets.
- Assuming read replicas give read-your-writes consistency.
- Do not load-test production or exhaust its connection limit; use an isolated environment or approved canary.

## Evaluation cases

- Activation positive: "Next.js on Vercel with 100 concurrent functions hits 'too many connections'" — expects pool math, serverless lifecycle, external pooling/Accelerate options and a verification plan.
- Activation positive: "Upgrade Prisma two majors on a Node service" — expects version matrix, upgrade-guide review, paired package upgrade, regeneration, migration check, smoke tests and rollback.
- Activation negative: "This `findMany` returns 10k rows" — projection/pagination belongs to `prisma-queries`.
- Activation negative: "Container image is too large because of the Prisma engine" — may involve engine/binary targets here, but generic image optimization belongs to `devops-deployment`.
- Compatibility: a project using an older engine default, a preview driver adapter, or a platform with read-only filesystem — expects version/platform discovery before configuration advice.
- Failure/security: `DATABASE_URL` with `connection_limit=100` on 50 Lambda functions sharing a 100-connection database — expects the multiplication, exhaustion finding and a safe pooling design.
- Rubric: states the deployment topology, pool equation and lifecycle, chooses a pooling strategy with limitations, pins/generates versions deterministically, and includes observability and upgrade verification.

## Related first-party skills

- `prisma` — family context and cross-child routing.
- `prisma-queries` — query cost and transaction duration that consume pool capacity.
- `prisma-migrations` — migration job separation and deploy ordering.
- `prisma-schema` — generator/engine changes and generated client output.
- `database` — server connection limits, pooling, replication and failover.
- `backend` — process lifecycle, graceful shutdown, retries and health checks.
- `devops-deployment` — build artifacts, rollout and rollback.
- `observability` — metrics, tracing and alerting across the ORM boundary.
- `reliability` — capacity, failure isolation and incident response.
- `security` — connection-string secrecy and log redaction.
- `testing` — load/concurrency verification.

Do not load all siblings. A serverless pooling task needs this capability, `database` and `devops-deployment`; add `observability` when instrumentation is part of the change.

## External recommendations

`supabase-postgres` — applicable only when the database is Supabase/Postgres and pooling or platform limits are involved. Optional, disabled by default, never bundled. Provider documentation takes precedence for connection limits and pooler behavior.

## Reference topics

- `references/pool-math.md` — sizing worksheet across runtimes, poolers and database limits.
- `references/lifecycle-and-serverless.md` — singleton patterns, shutdown, cold starts and connection storms.
- `references/versions-and-engines.md` — upgrade checklist, engine/adapter differences and compatibility matrix.
- `references/observability.md` — logs, metrics, tracing, error codes and alert thresholds.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Prisma connection-pool and deployment documentation, <https://www.prisma.io/docs> — `connection_limit`, `pool_timeout`, serverless, Accelerate and PgBouncer guidance.
- Prisma upgrade guides and releases, <https://github.com/prisma/prisma/releases> — major-version changes, Node requirements and engine/adapter evolution.
- The database provider's documentation — `max_connections`, pooling, failover and read replicas.
- PgBouncer documentation — pooling modes and prepared-statement/session limitations.
- The deployment platform's documentation — concurrency, cold starts, filesystem and shutdown behavior.

Verify version, release date and exact page path at authoring time. Do not invent defaults, benchmark numbers or version claims.

## Legacy knowledge to preserve

None specific; no Prisma content existed in v1.2.0. Preserve portable connection-pool and graceful-shutdown guidance from `database`/`backend`; do not copy platform configuration.

## Open questions

- How much Prisma Accelerate/Data Proxy detail belongs here versus a provider integration skill.
- Whether pool math should be a reference table or a small worksheet asset.
