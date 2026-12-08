# Pool and queries

Load this when tuning `*sql.DB`, fixing row lifecycle or reviewing statement construction.

## The pool

`*sql.DB` is a pool of zero or more connections, safe for concurrent use. Defaults verified against `database/sql` for go1.27.4 (2026-12-08):

| Setting | Default | Effect |
|---|---|---|
| `MaxOpenConns` | 0 (unlimited) | Maximum connections in use plus idle |
| `MaxIdleConns` | 2 | Idle connections retained; reduced to `MaxOpenConns` if larger |
| `ConnMaxLifetime` | 0 (no limit) | Maximum reuse age |
| `ConnMaxIdleTime` | 0 (no limit) | Maximum idle time |

Sizing:

- Start from the database's `max_connections`, subtract other clients and admin reserve, then divide by the number of application replicas.
- If a pooler (PgBouncer, a cloud proxy) sits in front, respect its pool mode and limit; the application pool is not the only limit.
- `MaxIdleConns` near `MaxOpenConns` avoids churn; a tiny idle pool under bursty traffic opens and closes connections constantly.
- A non-zero lifetime shorter than the database/proxy idle timeout avoids stale connections.
- Watch `DBStats`: `OpenConnections`, `InUse`, `Idle`, `WaitCount`, `WaitDuration`, `MaxIdleClosed`, `MaxLifetimeClosed`.

## Context

- Use `QueryContext`, `QueryRowContext`, `ExecContext`, `PrepareContext`, `PingContext`, `BeginTx`.
- The request context is cancelled on client disconnect and server shutdown; pass it down.
- Cancellation is advisory for drivers: `database/sql` documents that a driver without cancellation support does not return until the query completes.
- Check `ctx.Err()` before starting expensive work and after a long step.

## Row lifecycle

```go
rows, err := db.QueryContext(ctx, `SELECT id, subject FROM tickets WHERE status = $1`, status)
if err != nil {
	return nil, fmt.Errorf("list tickets: %w", err)
}
defer rows.Close()
for rows.Next() {
	var t Ticket
	if err := rows.Scan(&t.ID, &t.Subject); err != nil {
		return nil, fmt.Errorf("scan ticket: %w", err)
	}
	out = append(out, t)
}
if err := rows.Err(); err != nil {
	return nil, fmt.Errorf("iterate tickets: %w", err)
}
```

- Close immediately after the query, not at the end of a long function.
- Always check `rows.Err()` after the loop; a scan or network error may only appear there.
- `QueryRow` defers errors to `Scan`; handle `sql.ErrNoRows` explicitly.
- Scan nullable columns into `sql.Null[T]` (Go 1.22+), `sql.Null*` or a pointer - decide what NULL means.

## Parameterization

- Values are placeholders: `$1` for PostgreSQL/pgx, `?` for MySQL and SQLite, `@name` with `sql.Named`.
- Identifiers (column, table, direction) cannot be placeholders. Map user input through a fixed allow-list.
- Never format a predicate with `fmt.Sprintf` on user input.
- Prepared statements are safe for concurrent use; `db.Query` may prepare implicitly. Close explicit statements.

## Observability

- Log query shape, duration, rows and correlation ID; not parameter values that may contain PII.
- Export pool gauges and query latency histograms.
- A slow query with a healthy pool is a query problem; a fast query with high wait time is a pool problem.
