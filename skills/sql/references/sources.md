# Sources: SQL

All sources were opened on 2026-12-08. Versions are those published by the source at that date; a project's installed version must still be discovered from the server or manifest.

## Standard

| Source | Edition / version | URL | What it supports |
|---|---|---|---|
| ISO/IEC 9075-1:2023 | 6th edition, 2023-06 (Cor 1:2026) | https://www.iso.org/standard/76583.html | SQL framework, terminology, current standard edition |
| ISO/IEC 9075-2:2023 | 6th edition, 2023-06 (Cor 1:2026) | https://www.iso.org/standard/76584.html | Foundation: syntax and semantics of SQL statements |

The current SQL standard edition is **SQL:2023** (ISO/IEC 9075:2023), which replaced SQL:2016. It is under revision as of 2026 (`90.92` stage), but no successor edition is published.

## Engines

| Source | Version at check | URL | What it supports |
|---|---|---|---|
| PostgreSQL documentation | 19.0 (released 2026-11-19) | https://www.postgresql.org/docs/current/ | `SELECT` processing order, `LIMIT`/`OFFSET`, locking clause, joins, `LATERAL` |
| PostgreSQL versioning policy | Supported majors 15-19 | https://www.postgresql.org/support/versioning | Version support and EOL dates |
| MySQL 8.4 Reference Manual | 8.4 LTS | https://dev.mysql.com/doc/refman/8.4/en/ | Dialect, InnoDB locking, DDL behavior |
| MySQL release model | 8.4 and 9.7 LTS; 26.10 Innovation | https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html | Which lines are LTS vs Innovation |
| SQLite `SELECT` | 3.55.0 | https://sqlite.org/lang_select.html | Join types, `RIGHT`/`FULL` semantics |
| SQLite release history | 3.55.0 (2026-12-07); 3.54.1 (2026-10-16); 3.39.0 (2022-06-25) | https://sqlite.org/changes.html | `RIGHT`/`FULL OUTER JOIN` since 3.39.0 |

## Version caveats

- SQL standard features are not uniformly implemented. Always verify a construct on the target engine and version.
- SQLite gained `RIGHT` and `FULL OUTER JOIN` only in 3.39.0 (2022-06-25); older bundles (including some mobile OS libraries) reject them.
- MySQL has no native `FULL OUTER JOIN`; emulate it with `LEFT JOIN` plus the unmatched right rows via `UNION ALL`.
- MySQL LTS and Innovation lines differ: an Innovation release may change behavior that an LTS release holds stable. Do not quote a feature from one line as if it applies to another.
- PostgreSQL 14 reached end of life on 2026-11-12; a project on 14 should be flagged rather than assumed current.

## What was not verified

- No database was installed or queried while writing this skill; the SQL examples are illustrative and were not executed.
- Benchmark numbers are deliberately absent: none were measured.
- Behavior of specific drivers and ORMs is covered by the engine and ORM skills, not here.
