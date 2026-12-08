# Sources

All sources opened on **2026-12-08**. Upstream versions move; re-check before repeating a number.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| axum crate | 0.8.9 (2026-04-14), MIT, rust-version 1.80 | https://docs.rs/axum/latest/axum/ | Router, extractors (`FromRequestParts`/`FromRequest`), `IntoResponse`, middleware, `serve` |
| axum on crates.io | 0.8.9 latest | https://crates.io/crates/axum | Version and release date |
| actix-web crate | 4.22.0 (2026-12-08) | https://docs.rs/actix-web/latest/actix_web/ | `App`, resources, `FromRequest`, `Responder`, `ResponseError`, `HttpServer`, middleware |
| actix-web on crates.io | 4.22.0 latest | https://crates.io/crates/actix-web | Version and release date |
| Tokio crate | 1.54.1 (2026-10-21), MSRV 1.85 | https://docs.rs/tokio/latest/tokio/ | Runtime, tasks, signals, time |
| Tokio tutorial | current | https://tokio.rs/ | Runtime flavours, spawning, channels, `select` |
| tower-http crate | 0.7.1 (2026-08-31) | https://docs.rs/tower-http/latest/tower_http/ | `TraceLayer`, `TimeoutLayer`, `RequestBodyLimitLayer`, `CompressionLayer`, `CorsLayer` |
| SQLx crate | 0.9.1 (2026-11-18) | https://docs.rs/sqlx/latest/sqlx/ | Pools, transactions, migrations (detail in `rust-web-data`) |
| Diesel guides | 2.4.1 (2026-12-04) | https://diesel.rs/guides/ | Sync ORM, schema, migrations (detail in `rust-web-data`) |
| SeaORM crate | 2.0.4 (2026-09-27) | https://docs.rs/sea-orm/latest/sea_orm/ | Async ORM over SQLx (detail in `rust-web-data`) |
| tracing-subscriber | 0.3.23 (2026-03-13) | https://docs.rs/tracing-subscriber/latest/tracing_subscriber/ | `EnvFilter`, formatting (detail in `rust-web-operations`) |

## Version caveats

- The versions above are what was current on 2026-12-08, not what a project uses. Read
  `Cargo.lock`.
- docs.rs builds against specific dependency versions; its "Compatibility" prose can mention a
  Tokio or hyper version older than the project's. Trust the API pages, not the prose numbers.
- axum 0.8 is a different API surface from 0.7 (path syntax and more). actix-web 4 differs from 3.
- MSRV is a floor for the crate, not the project's toolchain; check `rust-toolchain.toml`.
