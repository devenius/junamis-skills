# Prisma operations sources and version gates

## When to load this reference

Load before quoting a pool default, a connection limit, an engine behavior or an upgrade requirement. Pool defaults and engine architecture changed between Prisma 6, 7 and the 8 RC; an unversioned claim is usually wrong for at least one of them.

## Verified version state

Observed on 2026-12-07:

| Item | State | Consequence |
|---|---|---|
| `prisma` npm `latest` | `8.0.0-rc.40` | An RC, not the stable default |
| `prisma` npm `prev` | `7.10.1` | Current stable line |
| Prisma 7 config | `prisma.config.ts`, or `prisma7.config.ts` in 7.10+ projects | Datasource URL lives here, not in `schema.prisma` |
| Prisma 7 pool ownership | Driver adapter for relational datasources | `connection_limit` URL parameters are a 6.x model |
| Prisma 6 pool ownership | Prisma's own pool | `connection_limit`, `pool_timeout`, `connect_timeout` |
| Prisma 8 migrations | TypeScript/JSON operation folders | Do not assume `migration.sql` |

```bash
node -p "require('prisma/package.json').version"
node -p "require('@prisma/client/package.json').version"
pnpm prisma -v
node -v
```

`prisma -v` reports the CLI, client, platform and engine components. Use it as the first evidence in any operations review.

## Defaults worth re-verifying

| Claim | Scope | Verify with |
|---|---|---|
| `pg` adapter `max: 10` | Prisma 7 | Adapter docs and the installed adapter's types |
| `connectionTimeoutMillis: 0` | Prisma 7 `pg` adapter | Adapter docs; a zero default means unbounded wait |
| `idleTimeoutMillis: 10s` | Prisma 7 `pg` adapter | Adapter docs |
| `connection_limit` = CPUs × 2 + 1 | Prisma 6 | v6 connection-pool docs |
| `pool_timeout` 10s | Prisma 6 | v6 connection-pool docs |
| Advisory lock timeout 10s | Prisma Migrate, 5.3+ | Migrate docs; not configurable |

Do not publish these as universal. A different adapter, a managed provider or a new major may change the number.

## Official documentation index

Connections and runtime:

- Connection pool: https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Connection management: https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management
- PgBouncer: https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/pgbouncer
- Databases connections overview: https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections

Deployment:

- Vercel: https://www.prisma.io/docs/orm/v7/prisma-client/deployment/serverless/deploy-to-vercel
- AWS Lambda: https://www.prisma.io/docs/orm/v7/prisma-client/deployment/serverless/deploy-to-aws-lambda
- Deploying database changes: https://www.prisma.io/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate

Observability and errors:

- Logging: https://www.prisma.io/docs/orm/v7/prisma-client/observability-and-logging/logging
- OpenTelemetry tracing: https://www.prisma.io/docs/orm/v7/prisma-client/observability-and-logging/opentelemetry-tracing
- Error reference: https://www.prisma.io/docs/orm/v7/reference/error-reference

Configuration and compatibility:

- Config reference: https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- CLI reference: https://www.prisma.io/docs/orm/v7/reference/prisma-cli-reference
- Database features: https://www.prisma.io/docs/orm/v7/reference/database-features

Releases and provider limits:

- Prisma releases: https://github.com/prisma/prisma/releases
- PostgreSQL 19 connections: https://www.postgresql.org/docs/19/runtime-config-connection.html
- PostgreSQL 19 monitoring: https://www.postgresql.org/docs/19/monitoring.html

## Upgrade evidence to collect

Before advising an upgrade, record:

1. The installed Prisma CLI, client, adapter, driver, Node and TypeScript versions.
2. The engine type and generated client output path.
3. The preview features in `schema.prisma`.
4. The runtime platform and whether the filesystem is writable at runtime.
5. The database engine, major and effective connection limit.
6. The deployment topology: replicas, autoscaling maximum, serverless concurrency, pooler.
7. The upgrade guide sections for every major crossed.
8. The smoke tests that cover a query, a relation, a transaction, an error path and a reconnect.

If any item is missing, the upgrade is `unverified`, not approved.

## Claims to avoid

- "Prisma's default pool is 10" without naming the version and adapter.
- "Set `connection_limit` on Prisma 7" without checking whether the project uses a driver adapter.
- "PgBouncer needs `pgbouncer=true`" without checking the installed major and adapter; that URL parameter belongs to the 6.x pool model.
- "Prisma supports OpenTelemetry" without confirming the installed instrumentation package and SDK setup.
- "Prisma metrics expose X" without confirming the preview feature or integration version.
- "Upgrade by bumping `@prisma/client`" without upgrading the CLI to the same version.
- "Prisma 8 is stable" while npm `latest` is an RC.
- "Read replicas scale reads" without accounting for lag and read-your-writes.

## Source hygiene

- Prefer official Prisma and provider documentation over blog posts.
- Date every version claim and state the observed dist-tag.
- Mark RC, preview and provider-specific behavior explicitly.
- Measure pool behavior; do not infer it from a default table alone.
- Do not claim a load test, failover drill or upgrade was run unless it was.

## Sources

- Prisma, *Connection pool* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Logging* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/observability-and-logging/logging
- Prisma, *Error reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- Prisma releases, accessed 2026-12-07: https://github.com/prisma/prisma/releases
- PostgreSQL 19, *Connections and Authentication* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-connection.html
