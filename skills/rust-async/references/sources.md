# Sources

All sources opened on **2026-12-08**. Re-check versions before repeating them.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Tokio on crates.io | 1.54.1 (2026-10-21); MSRV 1.85; LTS 1.51.x, 1.53.x | https://crates.io/crates/tokio | Current version, MSRV, LTS policy |
| Tokio tutorial: Spawning | current | https://tokio.rs/tokio/tutorial/spawning | Tasks, `JoinHandle`, `Send`, `'static` |
| Tokio tutorial: Select | current | https://tokio.rs/tokio/tutorial/select | `select!`, cancellation by dropping, pinning, per-task concurrency |
| Tokio tutorial: Channels | current | https://tokio.rs/tokio/tutorial/channels | mpsc/oneshot/broadcast/watch, bounded capacity, backpressure |
| Tokio topic: Bridging with sync code | current | https://tokio.rs/tokio/topics/bridging | Runtime flavours, `block_on`, `spawn_blocking`, message passing |
| Rust release notes | 1.100.1 (2026-11-27) | https://doc.rust-lang.org/stable/releases.html | Current stable compiler |
| The Rust Edition Guide | Rust 2024 since 1.85.0 | https://doc.rust-lang.org/edition-guide/ | Async-relevant edition changes (captures, temporaries, `unsafe extern`) |

## Version caveats

- Tokio's MSRV rose to 1.85 in 1.54.0. Projects on earlier lines may support older compilers; check the dependency's README.
- `CancellationToken` is provided by `tokio-util`, not `tokio`. Confirm that dependency and its version in the lockfile.
- Tokio's API develops continuously; `JoinSet`, runtime metrics, `select!` behaviour and test utilities differ by version. Verify against the installed crate's docs.
- Miri, loom and nextest track different release cadences from Tokio. Do not infer one version from another.
