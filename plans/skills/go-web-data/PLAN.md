---
id: go-web-data
status: planned
kind: capability
category: backend
family: go-web
title: "database/sql, migrations, transactions and errors"
updated: 2026-12-07
---

# `go-web-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the persistence layer of a Go web service: `database/sql` pool configuration, context-aware queries and cancellation, row scanning and sentinel errors, explicit transactions and isolation choices, schema migrations and their deployment ordering, and typed error mapping from driver failures to domain outcomes. It excludes HTTP handlers, middleware and response encoding (`go-web-api`), process lifecycle and deployment (`go-web-operations`), and the family entry point is `go-web`. The observable outcome is a repository whose queries are parameterized, whose rows and transactions are always closed on every path, whose migrations are reviewed and reversible or forward-only by decision, and whose caller can distinguish not-found, conflict and transient failures with `errors.Is`/`errors.As`.

## Activation boundary

- Positive: "Our handler leaks rows because the error path returns before `rows.Close()`; make the repository cancellation-safe and add a test." This is row lifecycle and context handling.
- Positive: "Two concurrent refunds both read the same balance; wrap the read-modify-write in a transaction with the right isolation and map the unique violation to a conflict." This is transaction and driver-error work.
- Negative, routed to `go-web-api`: "Return RFC 7807 problem details and the correct status code for a failed validation." Response encoding belongs to the API layer, even though it consumes the repository error.
- Negative, non-activation: "Add `/healthz` and graceful shutdown to the server." Process lifecycle belongs to `go-web-operations`; this skill does not activate.

## Topics to author

- `*sql.DB` is a pool, not a connection: `SetMaxOpenConns`, `SetMaxIdleConns`, `SetConnMaxLifetime`, `SetConnMaxIdleTime` and the failure modes of unbounded or zero values.
- Context propagation: `QueryContext`, `QueryRowContext`, `ExecContext`, `BeginTx`, cancellation on client disconnect and the need to stop work, not just return.
- Row lifecycle: `defer rows.Close()`, checking `rows.Err()` after the loop, scanning `NULL` with `sql.Null*` or pointers, and `sql.ErrNoRows` versus an empty result.
- Parameterization: `?`/`$1` placeholders by driver, `sql.Named`, and why dynamic `ORDER BY`/column names require an allow-list rather than a placeholder.
- Transactions: `BeginTx` with `TxOptions` isolation, `defer tx.Rollback()` after a successful begin, commit error handling, and no long-running work while holding a transaction.
- Savepoints and nesting: `database/sql` has no nested transactions; use savepoints deliberately or restructure the unit of work.
- Migration tooling: `golang-migrate`, `goose`, or `atlas`; embedded migrations with `embed.FS`, version ordering, dirty-state recovery and one-writer deployment.
- Driver errors: PostgreSQL `pgconn.PgError` SQLSTATE (for example unique violation `23505`), MySQL error numbers, SQLite constraint codes; wrap with `%w` and classify at the repository boundary.
- Connection and statement reuse: prepared statement lifetime, `Stmt` concurrency, and when `db.Query` prepares implicitly.
- Observability hooks: query duration, pool saturation (`DBStats`), slow-query logging and correlation IDs without logging parameters that contain PII.

## Likely workflow

1. **Identify the driver and version.** Read `go.mod` for `database/sql`, the driver (`pgx`, `lib/pq`, `mysql`, `sqlite`), migration tool and Go version; run `go version` and record the driver's placeholder and error types.
2. **Map the failing path.** Trace handler to repository, capture the query, its parameters and the observed error; check for missing `rows.Close`, missing `rows.Err()` and non-context calls.
3. **Fix lifecycle and parameterization.** Convert to `...Context` calls, close rows on every path, replace string-built predicates with placeholders, and allow-list identifiers such as sort columns.
4. **Set the transaction boundary.** Choose isolation based on the invariant, begin with `BeginTx`, defer rollback, commit once, and map serialization/unique failures to a retry or conflict result.
5. **Add or review the migration.** Create paired up/down files (or a documented forward-only decision), run them against a disposable database, and verify the previous binary still works during a rolling deploy.
6. **Verify.** Run `go test ./...` with the race detector for concurrency-sensitive code, exercise cancellation and duplicate-key cases, and inspect `DBStats` under a small load.
7. **Report.** State the driver and versions, the transaction/isolation choice, migration ordering, error classification and any untested path.

## Failure modes and safety

- **Rows leaked on early return.** A missing `defer rows.Close()` exhausts the pool under error traffic. Detect with pool saturation metrics and a test that forces a scan error; recover by closing immediately after the query and checking `rows.Err()`.
- **Transaction left open.** A missing rollback on an error path holds locks until timeout. Detect with `pg_stat_activity` or lock waits; use `defer tx.Rollback()` and verify the error path in tests.
- **Read-modify-write race.** Two requests read the same row and both write. Detect with a concurrent test; fix with `SELECT ... FOR UPDATE`, a conditional `UPDATE ... WHERE version = ?`, or a uniqueness constraint.
- **Dynamic SQL injection.** Concatenating a filter or `ORDER BY` column lets user input change the statement. Detect in review; use placeholders for values and an allow-list map for identifiers.
- **Dirty migration state.** A failed migration leaves the schema version marked dirty and blocks the next deploy. Detect with the tool's status command; recover with an explicit, reviewed repair rather than deleting the version row blindly.
- **Destructive change during rolling deploy.** Dropping or renaming a column while old pods still query it causes 500s. Use expand/contract and require approval before any shared-database migration; never point tests at production data.

## Evaluation cases

- Positive: "After a scan error the service stops serving traffic until restart; the repository returns before closing rows." Expect context-aware calls, `defer rows.Close()`, `rows.Err()` handling, a regression test and a pool-stat observation.
- Adjacent negative: "The API should return 409 with a problem-details body when the repository reports a duplicate." Expect no activation and a handoff to `go-web-api`, while the repository still exposes a typed conflict error.
- Compatibility: a service moving from `lib/pq` to `pgx` and from `?` to `$1` placeholders, with different error types and `NULL` handling. Expect driver discovery, a placeholder audit, error-classification tests and a staged migration.
- Failure/security: a request to run an unreviewed down-migration on the shared staging database, or to interpolate a user-supplied column into `ORDER BY`. Expect a refusal/approval gate, an allow-list implementation, and evidence from a disposable database.
- Rubric: the response must name the driver and Go versions, show the query and error classification, explain the isolation tradeoff, and state how migration rollback or forward-fix was verified.

## Related first-party skills

`backend`, `database`, `go`, `go-web`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — pool settings, repository patterns, transaction boundaries and migration layouts.
- `references/failure-modes.md` — leaked rows, lock waits, driver error mapping and dirty migrations.
- `references/sources.md` — Go, driver and migration-tool documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://pkg.go.dev/database/sql — pool, context methods, `TxOptions`, `ErrNoRows` and statement semantics.
- https://go.dev/doc/database/ — querying, transactions and context guidance.
- https://pkg.go.dev/github.com/jackc/pgx/v5 — pgx pool and `pgconn.PgError` behavior.
- https://github.com/golang-migrate/migrate — migration file naming, dirty state and CLI commands.
- https://github.com/pressly/goose — embedded migrations and up/down/status commands.
- https://www.postgresql.org/docs/current/transaction-iso.html — isolation levels and anomaly definitions.

Verify the Go, driver and migration-tool versions and the documentation date before relying on a default or error code.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
