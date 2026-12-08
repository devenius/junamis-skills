---
name: go-web-data
description: "Use when the persistence layer of a Go web service is the problem: database/sql pooling, context-aware queries, row lifecycle, parameterization, explicit transactions and isolation, migrations or driver-error classification. Covers raw SQL, sqlx, sqlc and ORM boundaries, and keeps HTTP response encoding in go-web-api and process lifecycle in go-web-operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: go-web
  category: backend
  kind: capability
---

# Go web data access

## Purpose and activation

Own the persistence layer of a Go web service: `*sql.DB` pool configuration, context-aware queries and cancellation, row scanning and sentinel errors, explicit transactions and isolation choices, schema migrations and their deployment ordering, and typed error mapping from driver failures to domain outcomes.

The observable outcome is a repository whose queries are parameterized, whose rows and transactions are closed on every path, whose migrations are reviewed and reversible or deliberately forward-only, and whose callers can distinguish not-found, conflict, invalid and transient failures with `errors.Is`/`errors.As`.

Activate when:

- rows leak, queries ignore cancellation, or the pool is exhausted;
- a read-modify-write race or a duplicate-key conflict needs a transaction boundary;
- a driver is changing (`lib/pq` to `pgx`) or placeholders change (`?` to `$1`);
- a migration must be added, reviewed, repaired or rolled out safely;
- repository errors must map to domain outcomes without leaking SQL;
- `sqlc`, `sqlx` or an ORM boundary is being chosen or reviewed.

## When not to use

- **Handler, middleware, JSON encoding or status contract:** use `go-web-api`; it consumes the repository error but owns the response.
- **Health, readiness, pprof, configuration, containers or rollout:** use `go-web-operations`.
- **Schema design, query planning or transaction theory:** use `database`; for isolation and retry policy `database-transactions`.
- **Go language semantics, generics or error values:** use `go-language`.
- **Goroutine lifetime outside the request/transaction path:** use `go-concurrency`.
- **Build, module or binary problems:** use `go-operations`.
- **A broad mixed Go service task:** start with `go-web`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `go version`; `go.mod` `go` directive; driver and helper versions from `go list -m all`. |
| Database | Engine and server version; disposable local instance or container; production topology (read replicas, pooler such as PgBouncer). |
| Driver | `pgx`, `lib/pq`, `mysql`, `sqlite`; placeholder syntax; error type and SQLSTATE/errno exposure; context-cancellation support. |
| Access style | Raw `database/sql`, `sqlx`, `sqlc` generated code, or ORM; generated-file boundaries. |
| Pool | `SetMaxOpenConns`, `SetMaxIdleConns`, `SetConnMaxLifetime`, `SetConnMaxIdleTime`; `DBStats`. |
| Queries | `...Context` methods, row close, `rows.Err()`, `NULL` scanning, `sql.ErrNoRows` handling. |
| Transactions | Helper or raw `BeginTx`, isolation level, rollback defer, commit error handling, retry policy. |
| Migrations | Tool and version (`golang-migrate`, `goose`, `atlas`), file naming, embedded FS, dirty state, one-writer policy. |
| Errors | Repository sentinels or typed errors; driver-error classification; logging and redaction. |
| Observability | Query duration, slow-query log, pool saturation, correlation IDs; no PII in parameters. |
| Acceptance | A failing test, a cancelled query that returns, a transaction that rolls back, a migration that applies and reverts. |

Version facts (checked 2026-12-08): Go 1.27.5 is the latest stable release and Go 1.26.11 is supported. Latest modules at that date are pgx v5.13.0, golang-migrate v4.20.1 and goose v3.30.2. PostgreSQL 19 documentation is current. Confirm the project's driver, database and migration-tool versions before relying on an error code or default.

## Workflow

1. **Identify the driver and version.** Read `go.mod`, `go list -m all` and the database configuration; record placeholder syntax and error types.
2. **Map the failing path.** Trace handler → repository → query; capture the statement, parameters (redacted) and observed error. Check for missing `rows.Close`, missing `rows.Err()` and non-context calls.
3. **Fix lifecycle and parameterization.** Convert to `...Context` calls, close rows on every path, replace string-built predicates with placeholders, and allow-list identifiers such as sort columns.
4. **Set the transaction boundary.** Choose isolation from the invariant, begin with `BeginTx`, defer rollback, commit once, and map serialization or unique failures to retry or conflict.
5. **Add or review the migration.** Create paired up/down files or document a forward-only decision; apply to a disposable database; confirm the previous binary still works during a rolling deploy.
6. **Verify.** Run `go test ./...` (and `-race` for concurrency), exercise cancellation and duplicate-key cases, and inspect `DBStats` under a small load.
7. **Report.** State driver and versions, the transaction/isolation choice, migration ordering, error classification and every untested path.

### Repository shape

Keep the data layer behind a consumer-side interface and translate driver errors there.

```go
type TicketRepo interface {
	Create(ctx context.Context, t Ticket) (Ticket, error)
	Get(ctx context.Context, id int64) (Ticket, error)
}

type pgTicketRepo struct{ db *sql.DB }

func (r *pgTicketRepo) Get(ctx context.Context, id int64) (Ticket, error) {
	var t Ticket
	err := r.db.QueryRowContext(ctx,
		`SELECT id, subject, status FROM tickets WHERE id = $1`, id).
		Scan(&t.ID, &t.Subject, &t.Status)
	switch {
	case errors.Is(err, sql.ErrNoRows):
		return Ticket{}, ErrNotFound
	case err != nil:
		return Ticket{}, fmt.Errorf("get ticket %d: %w", id, err)
	}
	return t, nil
}
```

The handler sees `ErrNotFound` or an opaque wrapped error; it never sees `sql.ErrNoRows` or a driver type. `$1` is PostgreSQL/pgx syntax; MySQL and SQLite commonly use `?`. Confirm the driver.

## Correctness, security and operations

- **`*sql.DB` is a pool, not a connection.** It is safe for concurrent use. Defaults verified on go1.27.5: `MaxIdleConns` is 2, `MaxOpenConns` is 0 (unlimited); non-positive lifetime/idle-time values mean connections are not closed for age/idle. Set all four from the database's connection budget, including poolers.
- **Every query takes the request context.** Use `QueryContext`, `QueryRowContext`, `ExecContext`, `BeginTx`. Cancellation only helps if the driver supports it; the `database/sql` documentation warns that drivers without cancellation support do not return until the query completes.
- **Close rows and check `rows.Err()`.** A scan error is often reported only by `rows.Err()`; an early return without `defer rows.Close()` holds a connection.
- **`QueryRow` defers errors to `Scan`.** Map `sql.ErrNoRows` explicitly; an empty result set from `Query` is not the same as no row.
- **Parameterize values, allow-list identifiers.** Placeholders cannot bind an `ORDER BY` column or a table name; use a map from user input to fixed SQL fragments.
- **Transactions have one owner.** `BeginTx` ties the transaction to a context; the sql package rolls back if it is cancelled, and `Commit` returns an error. `defer tx.Rollback()` after a successful begin, and do no network calls while holding the transaction.
- **`database/sql` has no nested transactions.** Use savepoints deliberately or restructure the unit of work.
- **Classify driver errors at the repository.** PostgreSQL exposes `*pgconn.PgError` with `Code` (SQLSTATE; unique violation is `23505`, serialization failure `40001`), MySQL uses error numbers, SQLite constraint codes. Wrap with `%w` and translate to domain errors.
- **Migrations are production changes.** Prefer expand/contract for destructive changes; never run an unreviewed down-migration on shared data; repair a dirty version explicitly instead of deleting the row.
- **Scan `NULL` deliberately.** `sql.Null[T]` exists from Go 1.22; pointers and `sql.Null*` are alternatives. Decide whether NULL is valid for the domain.
- **Do not log parameters that may contain PII or secrets.** Log the query shape, duration, row count and correlation ID.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Rows leaked on early return | Pool saturation; `DBStats.InUse` stays high | `defer rows.Close()` immediately after query; check `rows.Err()` |
| Transaction left open | Lock waits, `idle in transaction` | `defer tx.Rollback()`; verify the error path in a test |
| Read-modify-write race | Concurrent test shows lost update | `SELECT ... FOR UPDATE`, conditional update with a version, or a unique constraint plus retry |
| Dynamic SQL injection | Review finds concatenated input | Placeholders for values; allow-list for identifiers |
| Placeholder mismatch after driver change | `?` versus `$1` errors | Audit every statement; run the full test suite |
| Dirty migration | Tool status reports dirty | Reviewed repair or forward fix; never blindly delete the version row |
| Destructive migration during rollout | Old pods error after deploy | Expand/contract: add, backfill, switch reads, remove later |
| Pool exhaustion behind a pooler | `WaitCount` and latency rise | Align app pool with pooler and database limits |
| Context ignored | Cancelled request keeps running | Context methods end to end; driver cancellation check |
| Duplicate treated as 500 | Error not classified | Map unique violation to a conflict domain error |

Report blocked work with the statement, driver/version, error and missing database. Never claim a migration, query or race test passed when it did not run.

## Verification and completion criteria

```bash
go version
go list -m all
go test ./...
go test -race ./...
# migration tool, only against a disposable database
migrate -path ./migrations -database "$DEV_DATABASE_URL" up
migrate -path ./migrations -database "$DEV_DATABASE_URL" down 1
```

Task evidence:

- a test that forces a scan error and asserts rows are closed and the pool recovers;
- a concurrent test for the transaction invariant (lost update or duplicate);
- a cancellation test showing the query returns after the context is cancelled, or an explicit note that the driver cannot;
- `DBStats` before/after a small load: `OpenConnections`, `InUse`, `WaitCount`;
- migration up/down on a disposable database and the previous binary still working during a simulated rollout.

Complete when the driver and versions are recorded, every changed statement is parameterized and context-aware, the transaction/isolation choice is justified, the migration is reviewed and exercised, error classification is tested, and no unrun check is claimed.

## Related first-party skills

- `go-web` - family entry for a broad or mixed service task.
- `go-web-api` - the HTTP boundary that consumes repository errors.
- `go-web-operations` - deployment, health and observability of the service.
- `database`, `database-transactions` - schema, query and isolation decisions.
- `go`, `go-language`, `go-concurrency` - language semantics, error values, goroutine lifetime.
- `testing` - integration topology beyond `go test`.
- `observability-logging` - slow-query and pool metrics.
- `security-secrets` - database credentials and connection strings.

## External recommendations

None. `catalog/external-skills.yaml` was consulted on 2026-12-08 and contains no verified Go data-access entry.

## Sources

- `database/sql` documentation, go1.27.5 (published 2026-12-04): pool settings and defaults, context methods, `BeginTx`, `ErrNoRows`, `DBStats`. Accessed 2026-12-08. https://pkg.go.dev/database/sql
- Go Release History: Go 1.27.5 (2026-12-04), Go 1.26.11 (2026-11-10). https://go.dev/doc/devel/release
- Go database guide: querying, transactions and context. https://go.dev/doc/database/
- PostgreSQL 19 documentation, Transaction Isolation (current on 2026-12-08): Read Committed default, Repeatable Read, Serializable, SQLSTATE 40001. https://www.postgresql.org/docs/current/transaction-iso.html
- pgx v5 latest module version v5.13.0 (2026-11-11) via https://proxy.golang.org/github.com/jackc/pgx/v5/@latest, checked 2026-12-08.
- golang-migrate v4 latest module version v4.20.1 (2026-09-09) via https://proxy.golang.org/github.com/golang-migrate/migrate/v4/@latest, checked 2026-12-08.
- goose v3 latest module version v3.30.2 (2026-11-25) via https://proxy.golang.org/github.com/pressly/goose/v3/@latest, checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Pool and queries](references/pool-and-queries.md) | Tuning the pool, fixing row lifecycle or parameterizing statements |
| [Transactions](references/transactions.md) | Choosing isolation, retrying serialization failures or mapping driver errors |
| [Migrations](references/migrations.md) | Adding, reviewing, repairing or rolling out a schema change |
| [Failure modes](references/failure-modes.md) | Diagnosing a leak, lock wait, dirty migration or placeholder mismatch |
| [Sources](references/sources.md) | Checking which documentation or module version supports a claim |
