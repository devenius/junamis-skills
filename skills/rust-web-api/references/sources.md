# Sources

All sources opened on **2026-12-08**. Versions move; re-check before repeating an API or number.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| axum crate docs | 0.8.9 (2026-04-14) | https://docs.rs/axum/latest/axum/ | Routing, handlers, extractors, responses, error handling, middleware, state |
| axum `IntoResponse` | 0.8.9 | https://docs.rs/axum/latest/axum/response/trait.IntoResponse.html | Response conversion, `Result<T, E>` |
| axum `FromRequest`/`FromRequestParts` | 0.8.9 | https://docs.rs/axum/latest/axum/extract/index.html | Extractor traits and ordering |
| actix-web crate docs | 4.22.0 (2026-12-08) | https://docs.rs/actix-web/latest/actix_web/ | `App`, resources, `FromRequest`, `Responder`, `ResponseError`, middleware |
| tower-http | 0.7.1 (2026-08-31) | https://docs.rs/tower-http/latest/tower_http/ | Layer behaviour and ordering |
| axum on crates.io | 0.8.9 latest | https://crates.io/crates/axum | Version and release date |
| actix-web on crates.io | 4.22.0 latest | https://crates.io/crates/actix-web | Version and release date |

## Version caveats

- axum 0.8 differs from 0.7 in path syntax and several APIs; actix-web 4 differs from 3.
- OpenAPI tooling (`utoipa`, `aide`, and others) was named as ecosystem options only; their
  versions were not verified here. Resolve them from `Cargo.lock` before relying on an API.
- docs.rs prose can mention an older Tokio or hyper than the project uses; trust the API pages.
