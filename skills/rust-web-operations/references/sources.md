# Sources

All sources opened on **2026-12-08**. Versions move; re-check before repeating a number.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Tokio crate | 1.54.1 (2026-10-21), MSRV 1.85 | https://docs.rs/tokio/latest/tokio/ | Runtime, tasks, signals, time |
| Tokio topic: shutdown | current | https://tokio.rs/tokio/topics/shutdown | Graceful shutdown patterns and deadlines |
| Tokio signals | 1.x | https://docs.rs/tokio/latest/tokio/signal/ | `ctrl_c`, Unix `SignalKind` |
| axum crate | 0.8.9 (2026-04-14) | https://docs.rs/axum/latest/axum/ | `serve`, `with_graceful_shutdown`, `ServiceExt` |
| tower-http | 0.7.1 (2026-08-31) | https://docs.rs/tower-http/latest/tower_http/ | Trace, timeout, body limit, compression, CORS |
| tracing-subscriber | 0.3.23 (2026-03-13) | https://docs.rs/tracing-subscriber/latest/tracing_subscriber/ | `EnvFilter`, formatting |
| RustSec advisory database | current | https://rustsec.org/ | Advisories for `cargo audit` |
| cargo-deny | current | https://github.com/EmbarkStudios/cargo-deny | License, source and advisory checks |
| Tokio on crates.io | 1.54.1 latest | https://crates.io/crates/tokio | Version and date |

## Version caveats

- Layer names and defaults in tower-http change between majors; read the installed version.
- axum 0.8 differs from 0.7 in `serve` and middleware APIs.
- Tokio features are additive; `full` in one crate changes the build for all.
- `tokio-console` is a separate unstable tool; do not assume it is available.
- Platform probe and grace-period settings come from the deployment, not from these crates.
