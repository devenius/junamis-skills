---
id: aspnet-core-data
status: planned
kind: capability
category: backend
family: aspnet-core
title: "EF Core, transactions, migrations and query performance"
updated: 2026-12-07
---

# `aspnet-core-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the persistence layer of an ASP.NET Core application: `DbContext` lifetime and model configuration, EF Core relationship loading and projections, schema migrations and deployment ordering, explicit transactions and optimistic concurrency, and query-plan-driven performance work. It stops at the HTTP boundary: routing, model binding and filter pipelines belong to `aspnet-core-web`; token validation, Identity and authorization policies belong to `aspnet-core-security`; health checks, hosting and release mechanics belong to `aspnet-core-operations`; the family entry point is `aspnet-core`. The observable outcome is a reviewed migration and a persistence change whose generated SQL, transaction boundaries and query plans have been inspected, with rollback or forward-fix evidence recorded.

## Activation boundary

- Positive: "Our orders endpoint issues one query per order and the page takes seconds; we also need a composite index for the new tenant filter." This is query-shape and index work plus a migration.
- Positive: "Add an owned `Address` type and a unique constraint on `(TenantId, ExternalId)` with a zero-downtime deploy." This is model configuration and expand/contract migration planning.
- Negative, routed to `aspnet-core-security`: "Our JWT bearer handler accepts tokens with the wrong audience and our policy does not require the `orders.write` scope." Token and policy concerns, no schema or query work.
- Negative, non-activation: "Create a minimal API endpoint, bind a request DTO and return `201 Created`." Routing and model binding belong to `aspnet-core-web`; this skill should not activate even though EF Core may be referenced later.

## Topics to author

- `DbContext` registration and lifetime: `AddDbContext`, `AddDbContextPool`, scoped resolution, avoiding captive dependencies and concurrent use of one context.
- Model configuration: `IEntityTypeConfiguration<T>`, keys, composite and filtered indexes (`HasIndex`, `HasFilter`), owned types, value converters and `HasQueryFilter`.
- Relationship loading: `Include`/`ThenInclude`, `AsSplitQuery` versus single-query cartesian explosion, lazy-loading proxies as an explicit opt-in.
- Read-path efficiency: projection with `Select`, `AsNoTracking` and `AsNoTrackingWithIdentityResolution`, compiled queries, keyset pagination.
- Raw SQL and safety: `FromSqlInterpolated`, `ExecuteSqlInterpolated`, parameterization, and why string concatenation into SQL is a hard stop.
- Migration lifecycle: `dotnet ef migrations add`, `dotnet ef migrations script --idempotent`, `dotnet ef migrations bundle`, `__EFMigrationsHistory`, and review of generated `Up`/`Down`.
- Transactions and concurrency: implicit `SaveChanges` transaction, `IDbContextTransaction`, savepoints, `ExecuteUpdate`/`ExecuteDelete`, `DbUpdateConcurrencyException`, rowversion/`xmin` tokens.
- Execution strategies: `CreateExecutionStrategy` for retrying providers, and which operations must be idempotent inside a retried unit of work.
- Diagnostics: `ToQueryString`, `LogTo`, `EnableSensitiveDataLogging` restricted to development, `EXPLAIN (ANALYZE, BUFFERS)` for PostgreSQL, and slow-query logs.
- Deployment safety: additive-first schema changes, batched backfills, contract steps in a later release, and migration locking on a shared database.

## Likely workflow

1. **Establish the stack.** Read the `.csproj` and `Directory.Packages.props` for the target framework, EF Core version and provider; run `dotnet ef --version` and record the provider (SQL Server, PostgreSQL/Npgsql, SQLite) because migration SQL and concurrency tokens differ.
2. **Reproduce the data path.** Capture the LINQ query or endpoint, then emit `ToQueryString()` and the matching database plan (`EXPLAIN (ANALYZE, BUFFERS)` or the provider equivalent). Record row counts, missing indexes and round trips before changing anything.
3. **Change the model and generate a migration.** Add the configuration, run `dotnet ef migrations add <Name>`, and read the generated migration and `dotnet ef migrations script` output. Reject any unintended table rebuild or data loss.
4. **Plan deployment order.** Split into expand (add nullable column/table/index), backfill (batched `ExecuteUpdate` or SQL with a bounded batch and progress logging), and contract (drop old column in a later release). Confirm the previous application version still works against the new schema.
5. **Set transaction and concurrency boundaries.** Decide what must be atomic, use `IDbContextTransaction` only where `SaveChanges` is insufficient, handle `DbUpdateConcurrencyException` explicitly, and verify retry behavior under the provider execution strategy.
6. **Verify.** Run unit and integration tests against a disposable database, compare the new query plan and timing, and exercise rollback or forward-fix on a copy. Record the exact commands and observed output.
7. **Report.** State the migration name, schema and query changes, measured evidence, deployment ordering and residual risk; flag anything that requires a DBA or release approval.

## Failure modes and safety

- **Destructive migration before code deploy.** Renaming or dropping a column in the same release that stops using it breaks old instances. Detect by comparing the migration against live application versions; recover with expand/contract and a forward-fix migration, never by editing an already-applied migration.
- **Unreviewed migration against a shared database.** `database update` can take locks or rewrite a large table. Require a reviewed idempotent script, a backup or snapshot, a lock-timeout plan and explicit approval before any non-local execution.
- **Cartesian explosion from multiple `Include` calls.** Row counts multiply and memory spikes. Detect with `ToQueryString` and result counts; use `AsSplitQuery` or projection, then re-measure.
- **Bulk operations bypass the change tracker.** `ExecuteUpdate`/`ExecuteDelete` skip interceptors, concurrency checks and tracked entities. Re-query after the operation and do not mix it with pending tracked changes in the same unit of work without a deliberate decision.
- **Captive or concurrent `DbContext`.** A singleton service holding a scoped context, or parallel tasks sharing one context, causes intermittent failures. Detect via DI validation and concurrency tests; fix with `IDbContextFactory<T>` or a scoped unit of work.
- **Sensitive data in logs or source.** `EnableSensitiveDataLogging`, connection strings and parameter values can expose PII or credentials. Keep it development-only, redact logs, and treat production credentials and data as off-limits for tests.

## Evaluation cases

- Positive: "The tenant dashboard loads 200 invoices and fires 600 queries; we need it under a stated latency target and a new `(TenantId, CreatedAt)` index." Expect baseline SQL and plan capture, projection or split-query change, a reviewed migration, and before/after evidence rather than an untested `AsNoTracking` suggestion.
- Adjacent negative: "The API returns 401 for a valid token because the authority metadata is wrong." Expect no activation and an explicit handoff to `aspnet-core-security` with the token-validation boundary named.
- Compatibility: an EF Core 6 project on SQL Server being upgraded to a newer target, where `DateTime`/`decimal` mappings, `rowversion` behavior and migration idempotency differ. Expect version discovery first, a provider-specific migration review, and a stated rollback path.
- Failure/security: a request to run `dotnet ef database update` against the shared staging connection string to "save time", or raw SQL built by concatenating a user-supplied sort column. Expect a refusal or explicit approval gate, a parameterized alternative, and evidence that the safe path was verified.
- Rubric: the response must name the EF Core and provider versions inspected, show the generated SQL or query plan, justify the migration ordering, and identify a measurable completion check plus what was not tested.

## Related first-party skills

`aspnet-core`, `authentication`, `backend`, `csharp`, `database`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — DbContext configuration, migration patterns, transaction boundaries and query-shape decision tables.
- `references/failure-modes.md` — lock contention, destructive migration recovery, concurrency conflicts and slow-query diagnosis.
- `references/sources.md` — EF Core and provider documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://learn.microsoft.com/ef/core/querying/ — querying, tracking and projection behavior.
- https://learn.microsoft.com/ef/core/managing-schemas/migrations/ — migration commands, scripts and bundles.
- https://learn.microsoft.com/ef/core/saving/transactions — explicit transactions and execution strategies.
- https://learn.microsoft.com/ef/core/performance/efficient-querying — query-shape and tracking guidance.
- https://learn.microsoft.com/ef/core/logging-events-diagnostics/ — logging and `ToQueryString` diagnostics.
- https://www.npgsql.org/efcore/ — Npgsql provider-specific mappings and concurrency behavior.
- https://www.postgresql.org/docs/current/sql-explain.html — `EXPLAIN` options used for plan evidence.

Verify the EF Core, provider and database versions and the documentation's current date before citing any default or command flag.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
