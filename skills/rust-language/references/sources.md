# Sources

All sources opened on **2026-12-08**. Versions change; re-check before quoting.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Rust release notes | 1.100.1 (2026-11-27) | https://doc.rust-lang.org/stable/releases.html | Current stable compiler and language changes |
| The Rust Edition Guide | Rust 2024 since 1.85.0 | https://doc.rust-lang.org/edition-guide/ | Edition differences: temporary scopes, RPIT capture, `unsafe extern`, `gen`, match ergonomics |
| The Rust Programming Language, Appendix E | current stable | https://doc.rust-lang.org/stable/book/appendix-05-editions.html | Edition overview and interoperability |
| Announcing Rust 1.85.0 and Rust 2024 | 2025-02-20 | https://blog.rust-lang.org/2025/02/20/Rust-1.85.0 | Edition 2024 release |
| Miri repository and README | master, accessed 2026-12-08 | https://github.com/rust-lang/miri | UB classes Miri detects, its limits, nightly install |

## Version caveats

- Compiler and edition are independent: a crate on the 2018 edition still gets new standard-library APIs from a new compiler, but not edition-gated syntax.
- Error codes and diagnostics are stable identifiers, but the wording and suggested fixes change between releases. Treat the code as the anchor.
- `let` chains, RPIT capture details and match ergonomics reservations are edition/version dependent; confirm in the edition guide and the installed compiler.
- Miri tracks nightly and gives evidence for one execution, not a soundness proof.
