# Sources

All sources opened on **2026-12-08**. Upstream versions move; re-check before repeating a number.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Rust release notes | 1.100.1 (2026-11-27); 1.100.0 (2026-11-12) | https://doc.rust-lang.org/stable/releases.html | Current stable release, language and library changes |
| Rust release blog metadata | feed updated 2026-12-06 | https://blog.rust-lang.org/releases.json | Release history and dates |
| The Rust Edition Guide | Rust 2024 stable in 1.85.0 | https://doc.rust-lang.org/edition-guide/ | Editions, migration, 2024 changes |
| Announcing Rust 1.85.0 and Rust 2024 | 2025-02-20 | https://blog.rust-lang.org/2025/02/20/Rust-1.85.0 | Edition 2024 release |
| The Rust Programming Language, Appendix E | current stable | https://doc.rust-lang.org/stable/book/appendix-05-editions.html | Edition overview |
| Cargo Book: dependency resolution | current stable | https://doc.rust-lang.org/cargo/reference/resolver.html | Resolver versions and defaults |
| Cargo Book: `rust-version` | current stable | https://doc.rust-lang.org/cargo/reference/rust-version.html | MSRV declaration and expectations |
| Cargo Book: profiles | current stable | https://doc.rust-lang.org/cargo/reference/profiles.html | Built-in profile defaults |
| Clippy documentation: usage | current stable | https://doc.rust-lang.org/clippy/usage.html | Lint groups and denying warnings in CI |
| Tokio on crates.io | 1.54.1 (2026-10-21), MSRV 1.85 | https://crates.io/crates/tokio | Tokio version, MSRV, LTS lines |
| Tokio tutorial: spawning | current | https://tokio.rs/tokio/tutorial/spawning | `Send` + `'static`, tasks, `JoinHandle` |
| Tokio tutorial: select | current | https://tokio.rs/tokio/tutorial/select | `select!`, cancellation by dropping, pinning |
| Tokio tutorial: channels | current | https://tokio.rs/tokio/tutorial/channels | Channel types, backpressure, bounded queues |
| Tokio topic: bridging with sync code | current | https://tokio.rs/tokio/topics/bridging | Runtime flavours, `block_on`, `spawn_blocking` |
| Miri repository and README | master, accessed 2026-12-08 | https://github.com/rust-lang/miri | Miri scope, limitations, nightly installation |
| cargo-nextest changelog | 0.9.152 (2026-11-13) | https://nexte.st/changelog/ | Test runner version and behaviour |

## Version caveats

- The Rust Project supports only the latest stable release. "Supported" does not mean an older toolchain is unusable; it means no fixes are promised.
- Tokio's MSRV changed with 1.54; a project on an older Tokio may have a lower floor. Read the dependency's own README rather than assuming.
- Cargo defaults (resolver, profiles) can change between releases. The tables here reflect the Cargo Book on 2026-12-08; check `cargo --version` in the project.
- Miri tracks nightly and has no stable version. A Miri result is evidence for one execution, not a soundness proof.
- cargo-nextest does not run doctests on stable; `cargo test --doc` remains a separate step.
