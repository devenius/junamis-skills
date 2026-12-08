# Toolchain, edition and MSRV discovery

## Read these files first

| File | What it decides |
|---|---|
| `rust-toolchain.toml` | Channel (`stable`, `beta`, `nightly`, a pinned `1.100.1`), components (`clippy`, `rustfmt`, `miri`), targets, profile |
| `Cargo.toml` `[package]` | `edition`, `rust-version`, `resolver` (or workspace inheritance) |
| `Cargo.toml` `[workspace]` | Members, `resolver`, shared package and dependency settings |
| `.cargo/config.toml` | Target defaults, linker, rustflags, aliases, registry configuration |
| `Cargo.lock` | Exact dependency graph; must be committed for binaries and applications |
| CI configuration | The toolchain matrix that actually gates merges |

If `rust-toolchain.toml` is absent and `rustup` is in use, the default toolchain applies, which may differ from CI. Record both.

## Versions (checked 2026-12-08)

- Rust stable: **1.100.1** (2026-11-27), following 1.100.0 (2026-11-12). The project supports only the latest release and ships every six weeks.
- Editions: **2015, 2018, 2021, 2024**. Rust 2024 has been stable since **1.85.0** (2025-02-20).
- Tokio: **1.54.1** (2026-10-21), MSRV 1.85 for the 1.54 line; LTS lines are 1.51.x (until March 2027) and 1.53.x (until September 2027), both MSRV 1.71.

These are current upstream facts, not what is installed. Always run `rustc --version` and `cargo --version` in the project.

## Edition versus version

An edition is an opt-in bundle of otherwise-breaking changes. The compiler version is independent: a 2021-edition crate can be built by the newest compiler, and crates of different editions link together. Edition changes affect parsing and a few semantics, not the whole language.

Notable differences to check before advising:

- **2015 → 2018:** module path changes, `extern crate` no longer needed, `async`/`await` keywords, `dyn Trait` idiom.
- **2018 → 2021:** `IntoIterator` for arrays, disjoint closure captures, default Cargo feature resolver 2, panic macro consistency.
- **2021 → 2024:** RPIT lifetime capture rules, `if let` and tail-expression temporary scopes, `unsafe extern` blocks, `unsafe_op_in_unsafe_fn` warning, `gen` keyword reservation, `static mut` reference restrictions, Cargo resolver 3, rustfmt style editions.

Use `cargo fix --edition` to migrate, then review the diff; the guide warns that fixes are conservative and preserve behaviour rather than recommend the new semantics.

## MSRV policy

`rust-version` (respected since Cargo 1.56) is a declared floor. Cargo errors when the toolchain is older, unless the user passes `--ignore-rust-version`. It is not a proof: test the floor in CI.

- Resolver 3 (default with edition 2024, requires Rust 1.84+) changes `resolver.incompatible-rust-versions` from `allow` to `fallback`, so dependency selection prefers versions compatible with the declared `rust-version`.
- Tokio 1.54 raised its MSRV to 1.85. Raising a dependency can therefore raise the project's effective floor even when the manifest is unchanged.
- Changing `rust-version` is treated by Cargo as a minor incompatibility.

## Resolver defaults

| Edition | Default resolver |
|---|---|
| 2015 / 2018 | 1 |
| 2021 | 2 |
| 2024 | 3 |

The resolver is workspace-global; a virtual workspace sets it in `[workspace]`. Resolver 2 stops unifying features across target-specific dependencies, build-dependencies/proc-macros and dev-dependencies in the situations described in the Cargo Book. Resolver 3 adds the MSRV-aware behaviour above.
