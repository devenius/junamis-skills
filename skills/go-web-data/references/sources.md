# Sources

Opened for this skill on 2026-12-08. Versions are those shown at that time; projects may pin older ones.

| Source | Version / date | Used for |
|---|---|---|
| https://pkg.go.dev/database/sql | go1.27.4 (2026-11-10) | Pool defaults, context methods, `BeginTx`, `ErrNoRows`, `DBStats`, driver cancellation caveat |
| https://go.dev/doc/devel/release | Go 1.27.4 (2026-11-10), Go 1.26.11 (2026-11-10) | Current release and support policy |
| https://go.dev/doc/database/ | Current guide | Querying, transactions and context usage |
| https://www.postgresql.org/docs/current/transaction-iso.html | PostgreSQL 19 (current) | Isolation levels, anomalies, `40001` retry guidance |
| https://proxy.golang.org/github.com/jackc/pgx/v5/@latest | v5.13.0 (2026-11-11) | pgx latest module |
| https://proxy.golang.org/github.com/golang-migrate/migrate/v4/@latest | v4.20.1 (2026-09-09) | golang-migrate latest |
| https://proxy.golang.org/github.com/pressly/goose/v3/@latest | v3.30.2 (2026-11-25) | goose latest |

## Caveats

- No Go toolchain or database was available while authoring; no statement, migration or race test in this skill was executed.
- `database/sql` defaults are documented for the current release and may change; the page itself says the default max idle connections "may change in a future release".
- Driver error types and SQLSTATE exposure differ by driver and version; inspect the project's driver.
- Isolation behaviour is database-specific. The table here is PostgreSQL's; MySQL, SQLite and others differ.
- Migration tool commands shown are golang-migrate style; goose and atlas use different flags.
