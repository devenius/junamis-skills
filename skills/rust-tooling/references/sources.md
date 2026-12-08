# Sources

All sources opened on **2026-12-08**. Build defaults change between Cargo releases; re-check.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Rust release notes | 1.100.1 (2026-11-27) | https://doc.rust-lang.org/stable/releases.html | Current stable compiler |
| Cargo Book: dependency resolution | current stable | https://doc.rust-lang.org/cargo/reference/resolver.html | Resolver 1/2/3, feature unification, MSRV-aware selection |
| Cargo Book: profiles | current stable | https://doc.rust-lang.org/cargo/reference/profiles.html | Built-in profile defaults and overrides |
| Cargo Book: `rust-version` | current stable | https://doc.rust-lang.org/cargo/reference/rust-version.html | MSRV declaration, resolver interaction, policy |
| Clippy documentation: usage | current stable | https://doc.rust-lang.org/clippy/usage.html | Lint groups, `build.warnings`, fixing |
| cargo-nextest changelog | 0.9.152 (2026-11-13) | https://nexte.st/changelog/ | Runner version and behaviour |
| cargo-nextest installation | current | https://nexte.st/docs/installation/pre-built-binaries/ | Supported platforms, install paths |
| The Rust Edition Guide | Rust 2024 since 1.85.0 | https://doc.rust-lang.org/edition-guide/ | Edition-specific Cargo and rustfmt changes |
| Tokio on crates.io | 1.54.1 (2026-10-21), MSRV 1.85 | https://crates.io/crates/tokio | An example dependency whose MSRV affects the graph |

## Version caveats

- Cargo's resolver defaults follow the edition; a workspace can override the resolver explicitly.
- Profile defaults are Cargo's, not Rust's; a manifest may override any of them.
- Clippy lints are added, renamed and deprecated across releases. Pin or record the toolchain that produced a lint result.
- nextest has its own MSRV for building nextest and for running tests; it is independent of the project's MSRV.
- Cross-compilation toolchain names differ by distribution; the linker name in examples is a placeholder to confirm on the host.
