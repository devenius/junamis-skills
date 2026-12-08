---
name: aspnet-core-data
description: "Use for the EF Core persistence layer of an ASP.NET Core app: DbContext registration and lifetime, model configuration and indexes, relationship loading and N+1 or cartesian-explosion diagnosis, tracking versus projection, migrations and zero-downtime deploy ordering, explicit transactions, optimistic concurrency and raw-SQL boundaries. Not for routing or model binding, token and policy design, or hosting and health checks."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aspnet-core
  category: backend
  kind: capability
---

# ASP.NET Core data

## Purpose and activation

This capability owns persistence in an ASP.NET Core application: `DbContext` lifetime and model configuration, relationship loading and projections, schema migrations and deployment ordering, transactions and concurrency, and query-plan-driven performance work. It stops at the HTTP boundary.

Activate when:

- a list endpoint issues N+1 queries, multiplies rows through multiple `Include` calls, or tracks entities it never updates;
- a schema change needs a migration, an index, a data backfill or a zero-downtime rollout;
- a unit of work spans several saves or an external side effect and needs an explicit transaction;
- a concurrency token, `DbUpdateConcurrencyException` or bulk `ExecuteUpdate`/`ExecuteDelete` is involved;
- raw SQL, provider-specific mapping or query-plan evidence is required.

The outcome is a reviewed migration and a persistence change whose generated SQL, transaction boundaries and query plans were inspected, with rollback or forward-fix evidence recorded.

## When not to use

- **Endpoint routing, binding, validation, filters or result shaping**: use `aspnet-core-web`; EF Core may appear later but is not the subject.
- **Token validation, Identity stores, authorization policies, CORS or data protection**: use `aspnet-core-security`.
- **Configuration precedence, health checks, telemetry, shutdown or deployment**: use `aspnet-core-operations`.
- **SDK and hosting discovery across concerns**: start with `aspnet-core`.
- **Database engine configuration, replication, backup or SQL tuning without EF**: use `database`, `database-performance`, `postgresql-queries` or the provider's operations skill.
- **Schema design conventions independent of EF**: use `database-modeling`.
- **C# language mechanics**: use `csharp` (planned).

## Project discovery

| Area | Evidence to collect |
|---|---|
| Stack | TFM, EF Core and provider package versions (`Microsoft.EntityFrameworkCore.*`, `Npgsql.EntityFrameworkCore.PostgreSQL`, `Microsoft.EntityFrameworkCore.SqlServer`, `Microsoft.EntityFrameworkCore.Sqlite`), `dotnet ef --version` |
| Context | Every `DbContext`, its registration (`AddDbContext`, `AddDbContextPool`, `AddDbContextFactory`), lifetime and constructor options |
| Model | `DbSet` properties, `OnModelCreating`, `IEntityTypeConfiguration<T>`, keys, indexes, owned/complex types, value converters, query filters |
| Provider | Database engine and version; connection string source (never the value) |
| Migrations | `Migrations/` contents, `__EFMigrationsHistory` state, whether migrations run at startup |
| Query patterns | `Include`, `AsSplitQuery`, `AsNoTracking`, projection, lazy-loading proxies, compiled queries |
| Transactions | `SaveChanges` calls per request, `IDbContextTransaction`, execution strategy, concurrency tokens |
| Diagnostics | `ToQueryString`, `LogTo`, `EnableSensitiveDataLogging` (development only), slow-query logs |
| Tests | Test database strategy (container, SQLite, in-memory), integration tests |
| Acceptance | A measured before/after query count, plan or timing, plus a migration review |

```bash
dotnet --info
dotnet ef --version
rg -n "AddDbContext|Use(Npgsql|SqlServer|Sqlite)|Include\(|AsSplitQuery|AsNoTracking|ExecuteUpdate|ExecuteDelete|HasQueryFilter|HasIndex" --glob "*.cs"
find . -type d -name Migrations
```

If the EF Core or provider version cannot be determined, stop before advising on an API that may not exist.

## Workflow

1. **Establish the stack.** Read the project and central package files for the TFM and EF Core/provider versions. Record the provider, because migration SQL and concurrency tokens differ.
2. **Reproduce the data path.** Capture the LINQ query or endpoint, emit `ToQueryString()`, and get the database plan (`EXPLAIN (ANALYZE, BUFFERS)` for PostgreSQL or the provider equivalent). Record row counts, missing indexes and round trips before changing anything.
3. **Change the model and generate a migration.** Add configuration, run `dotnet ef migrations add <Name>`, and read both the generated migration and `dotnet ef migrations script` output. Reject unintended table rebuilds or data loss.
4. **Plan deployment order.** Split into expand (nullable column, table, index), backfill (batched, logged, bounded), and contract (drop old column in a later release). Confirm the previous app version still works against the new schema.
5. **Set transaction and concurrency boundaries.** Decide what must be atomic. Use `IDbContextTransaction` only where `SaveChanges` is insufficient. Handle `DbUpdateConcurrencyException` explicitly and verify retry behaviour under the provider execution strategy.
6. **Verify.** Run tests against a disposable database, compare the new plan and timing, and exercise rollback or forward-fix on a copy. Record exact commands and observed output.
7. **Report.** State the migration name, schema and query changes, measured evidence, deployment ordering and residual risk. Flag anything needing a DBA or release approval.

### Loading strategy

| Strategy | Use when | Cost |
|---|---|---|
| Projection (`Select`) | Read-only DTOs, lists, dashboards | Must keep the shape in sync; no change tracking |
| `Include` (single query) | One collection, small result | Cartesian explosion with multiple collections |
| `AsSplitQuery` | Multiple collections, wide rows | Several round trips; results buffered |
| Explicit loading | Related data needed conditionally | Extra round trip per use |
| Lazy loading | Rarely; explicit opt-in only | Hidden N+1; requires proxies |

`AsNoTracking()` removes snapshotting and identity resolution; use `AsNoTrackingWithIdentityResolution()` when the same entity appears many times in one result. Track only when you intend to update.

## Correctness, security and operations

**Correctness.** One `DbContext` is not thread-safe: never share it across parallel tasks. `SaveChanges` is transactional for the changes in that call, not across calls. Bulk `ExecuteUpdate`/`ExecuteDelete` bypass the change tracker, interceptors and concurrency checks; do not mix them with pending tracked changes without a deliberate decision. Migrations are append-only once applied: fix forward, never edit an applied migration.

**Security.** Always parameterise raw SQL: `FromSqlInterpolated` and `ExecuteSqlInterpolated` compose safely; string concatenation with user input is a hard stop. Never log connection strings, parameters or PII; `EnableSensitiveDataLogging` stays in development. Apply tenant query filters and still verify ownership at the endpoint. Database credentials belong in a secret store.

**Performance.** Measure with a plan, not intuition. Missing or wrong composite indexes, over-fetching columns, tracking read-only data, N+1 and cartesian explosion are the common causes. Keyset pagination beats `Skip`/`Take` at depth. Re-measure after each change and keep the evidence.

**Operations.** Prefer a reviewed idempotent script or migration bundle over `database update` against shared environments. Take a backup or snapshot, set a lock timeout, and get explicit approval. Keep startup migration separate from readiness unless the rollout order guarantees it.

**Version-dependent advice.** EF Core majors change translation, defaults and APIs; EF Core 11 requires .NET 11 and adds migration and provider behaviour described in the release notes. `DateTime`/`decimal` mappings, `rowversion` versus PostgreSQL `xmin`, and idempotent scripts differ by provider and version. Confirm against the installed set.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Destructive migration before code deploy | Old instances break; script drops/renames a column still in use | Expand/contract; forward-fix migration; never edit an applied migration |
| Unreviewed migration on a shared database | `database update` takes locks or rewrites a large table | Reviewed idempotent script, backup, lock-timeout plan, explicit approval |
| Cartesian explosion | Row counts multiply with multiple `Include`; memory spikes | `AsSplitQuery` or projection; re-measure |
| Bulk operation bypasses tracking | Interceptors/concurrency checks skipped; stale tracked entities | Re-query after the operation; do not mix with pending changes |
| Captive or concurrent `DbContext` | Intermittent failures; scope-validation exception; "second operation started" | `IDbContextFactory<T>` or a scoped unit of work; never parallelise on one context |
| N+1 queries | Statement log shows one query per row | Projection or eager loading; assert the query count |
| Sensitive data in logs or source | Connection strings, parameters or PII in output | Development-only logging, redaction, secret store |
| Unhandled concurrency conflict | `DbUpdateConcurrencyException` reaches the client as 500 | Catch it, reload, decide retry/merge/409, and test the path |

Never run a migration against a shared or production database without explicit approval and a recovery plan. Report blocked work with the exact command not run and the evidence missing.

## Verification and completion criteria

```bash
dotnet ef migrations list
dotnet ef migrations script --idempotent --output /tmp/schema.sql
dotnet ef migrations has-pending-model-changes
dotnet test --filter "FullyQualifiedName~Data"
```

Evidence to capture: EF Core and provider versions; the LINQ query and `ToQueryString()` output; the database plan before and after; row counts and timing; the migration `Up`/`Down` review; deployment ordering; transaction and concurrency decisions; and the rollback or forward-fix check.

Complete when the migration is reviewed and reversible or forward-fixable, the query plan improvement is measured, concurrency and transaction boundaries are explicit, tests run against a disposable database, and unverified paths are labelled. Never claim an unrun migration or benchmark.

## Related first-party skills

- `aspnet-core` — family entry point.
- `aspnet-core-web` — HTTP boundary that calls this layer.
- `aspnet-core-security` — tenant/identity context and authorization.
- `aspnet-core-operations` — configuration, health and deployment.
- `database`, `database-modeling`, `database-migrations`, `database-transactions`, `database-performance` — engine and generic persistence guidance.
- `postgresql-queries`, `postgresql-concurrency` — PostgreSQL plan and concurrency specifics.
- `csharp` (planned) — language features in queries and configuration.
- `testing`, `testing-integration` — test strategy for disposable databases.
- `authentication` — identity protocol concerns.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies. First-party fallback: this skill, the family entry and the `database*` skills.

## Sources

All opened 2026-12-08.

- EF Core releases and planning (EF Core 10 targets .NET 10; EF Core 11 is the next major). https://learn.microsoft.com/en-us/ef/core/what-is-new/
- What's New in EF Core 11, updated 2026-08-10 (EF11 requires the .NET 11 SDK and runtime). https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/whatsnew
- Efficient Querying, updated 2026-12-02 (projection, pagination, cartesian explosion, tracking, raw SQL, async). https://learn.microsoft.com/en-us/ef/core/performance/efficient-querying
- Migrations Overview, updated 2026-08-11 (migration creation and application, history table, deployment guidance). https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/
- .NET and .NET Core Support Policy, updated 2026-11-10. https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [DbContext and model](references/dbcontext-and-model.md) | Registering a context, configuring keys, indexes, owned/complex types, converters or query filters |
| [Queries and performance](references/queries-and-performance.md) | Diagnosing N+1, cartesian explosion, tracking overhead, pagination or a bad plan |
| [Migrations and transactions](references/migrations-and-transactions.md) | Planning a schema rollout, an explicit transaction, a concurrency token or a bulk operation |
| [Sources](references/sources.md) | Confirming a version, page or date behind a claim |
