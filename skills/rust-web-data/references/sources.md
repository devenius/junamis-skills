# Sources

All sources opened on **2026-12-08**. Versions move; re-check before repeating a number.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| SQLx crate docs | 0.9.1 (2026-11-18) | https://docs.rs/sqlx/latest/sqlx/ | Pool, transactions, executors, `sqlx::test`, migrations |
| SQLx upgrade guide | 0.8 -> 0.9 | https://sqlx.dev/upgrading/ | Breaking changes: 0.9.0 on 2026-05-21, 0.9.1 on 2026-11-18 |
| SQLx on crates.io | 0.9.1 latest | https://crates.io/crates/sqlx | Version and date |
| Diesel guides | 2.4.1 (2026-12-04), rust-version 1.88, edition 2024 | https://diesel.rs/guides/ | Getting started, transactions, migrations |
| Diesel on crates.io | 2.4.1 latest | https://crates.io/crates/diesel | Version, MSRV, edition |
| SeaORM docs | 2.0.4 (2026-09-27) | https://docs.rs/sea-orm/latest/sea_orm/ | Entities, transactions, migrator |
| PostgreSQL documentation | current docs; server version project-specific | https://www.postgresql.org/docs/ | Concurrency control, transactions, `max_connections`, SQLSTATE |

## Version caveats

- SQLx 0.9 is a breaking release from 0.8; APIs and features differ. Read the upgrade guide.
- Diesel 2.4 requires Rust 1.88 and uses edition 2024; older projects may be on 2.3 or earlier.
- The PostgreSQL server version is not assumed here; read it from the deployment or `SELECT version()` in a non-production environment.
- Compile-time `query!` checking requires `DATABASE_URL` at build time or a prepared offline cache; do not assume it is enabled from the presence of `macros`.
