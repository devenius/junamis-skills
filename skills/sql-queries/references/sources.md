# Sources: SQL queries

All sources opened on 2026-12-08.

| Source | Version / edition | URL | Supports |
|---|---|---|---|
| ISO/IEC 9075-2:2023 | 6th ed., 2023-06 (Cor 1:2026) | https://www.iso.org/standard/76584.html | Standard query semantics |
| PostgreSQL *SELECT* | 19.0 (2026-11-19) | https://www.postgresql.org/docs/current/sql-select.html | Processing order, joins, `LATERAL`, `LIMIT`/`OFFSET`, locking clause |
| PostgreSQL *Window Functions* | 19.0 | https://www.postgresql.org/docs/current/functions-window.html | Window function list, frames, default frame behavior |
| SQLite *SELECT* | 3.55.0 current; SELECT page last updated 2026-11-16 | https://sqlite.org/lang_select.html | Join semantics, right/full joins |
| SQLite release history | 3.55.0 (2026-12-07); 3.54.1 (2026-10-16); 3.39.0 (2022-06-25) | https://sqlite.org/changes.html | `RIGHT`/`FULL OUTER JOIN` availability |
| MySQL 8.4 Reference Manual | 8.4 LTS | https://dev.mysql.com/doc/refman/8.4/en/ | Dialect and optimizer behavior |

## Version caveats

- Window functions require MySQL 8.0+, SQLite 3.25+; they are standard from SQL:2003.
- SQLite `RIGHT`/`FULL OUTER JOIN` requires 3.39.0+ (2022-06-25).
- MySQL has no native `FULL OUTER JOIN`.
- `LATERAL` support varies: standard-optional, PostgreSQL native, SQL Server as `APPLY`, MySQL only in newer versions.
- `FILTER` on aggregates and `GROUPS` frame mode are not universal.
- The standard edition is SQL:2023; individual features have been added over many editions, so "standard" does not mean "in every engine".

## Not verified / not run

- No queries were executed against any database while writing this skill; examples are illustrative.
- No timings or benchmark numbers are given, because none were measured.
