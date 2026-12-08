# Sources: SQL safety

All sources opened on 2026-12-08.

| Source | Version / edition | URL | Supports |
|---|---|---|---|
| ISO/IEC 9075-2:2023 | 6th ed., 2023-06 (Cor 1:2026) | https://www.iso.org/standard/76584.html | Standard SQL structure, identifiers, prepared statements |
| PostgreSQL documentation | 19.0 (released 2026-11-19) | https://www.postgresql.org/docs/current/ | Roles, RLS, `lock_timeout`, `EXECUTE ... USING`, `format()` |
| MySQL 8.4 Reference Manual | 8.4 LTS | https://dev.mysql.com/doc/refman/8.4/en/ | Accounts, privileges, DDL behavior |
| SQLite *Transactions* | page updated 2026-02-18 | https://sqlite.org/lang_transaction.html | Transaction and error behavior |
| OWASP SQL Injection Prevention Cheat Sheet | current | https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html | Parameterized queries, allow-list validation, least privilege, escaping is discouraged |

## Version caveats

- Placeholder syntax and prepared-statement behavior are driver-specific, not engine-wide (`$1`, `?`, `%s`, `:name`).
- DDL transactionality differs: PostgreSQL transactional, MySQL implicitly commits, SQLite mostly transactional.
- Online DDL and concurrent index options differ by engine and version.
- PostgreSQL `NOT VALID` + `VALIDATE CONSTRAINT` is PostgreSQL-specific.
- MySQL LTS (8.4, 9.7) and Innovation lines can differ in behavior; verify the line.

## Not verified / not run

- No injection test, migration or role change was executed while writing this skill.
- No external scanner or tool was run.
