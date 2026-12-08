# Cargo workspaces, features and profiles

## Workspace layout

```toml
# root Cargo.toml
[workspace]
members = ["crates/*", "apps/server"]
exclude = ["vendor/legacy"]
resolver = "3"

[workspace.package]
edition = "2024"
rust-version = "1.85"
license = "MIT"

[workspace.dependencies]
serde = { version = "1", features = ["derive"] }
```

```toml
# member Cargo.toml
[package]
name = "server"
edition.workspace = true
rust-version.workspace = true

[dependencies]
serde.workspace = true
```

- `resolver` belongs at the workspace root (in `[workspace]` for a virtual workspace). Member values are ignored.
- Workspace inheritance reduces drift but hides the effective value; `cargo metadata` shows the resolved result.
- `members` globs include every matching package. Check `cargo metadata` after adding directories, and use `exclude` deliberately.
- A root package plus `[workspace]` is common; a virtual workspace has no root package.
- `default-members` controls what plain `cargo build`/`test` selects; otherwise it is all members (or the root package in a non-virtual workspace).

## Resolver versions

| Resolver | Default for | Behaviour |
|---|---|---|
| 1 | Edition 2015/2018 | Legacy feature unification |
| 2 | Edition 2021 | No unification across target-specific deps, build-deps/proc-macros, or inactive dev-deps |
| 3 | Edition 2024 (requires Rust 1.84+) | Resolver 2 plus MSRV-aware dependency selection (`incompatible-rust-versions = "fallback"`) |

A resolver change can alter the dependency graph without any dependency change. Treat it as a build change and diff `cargo tree` before and after.

## Features

Features are **additive**: enabling a feature must only add capability, never remove or switch it. Cargo unifies features across all selected packages in a build.

```toml
[features]
default = ["std"]
std = []
json = ["dep:serde_json"]
tls = ["dep:rustls", "dep:tokio-rustls"]
```

- `dep:serde_json` enables the optional dependency without creating an implicit feature of the same name.
- `pkg/feature` enables a dependency's feature; `pkg?/feature` only if `pkg` is already enabled.
- `default-features = false` at each dependency site if you want to control the baseline; remember unification can still enable defaults elsewhere.
- Do not encode mutually exclusive runtimes or backends as features that change behaviour in the same build. Use separate crates, `cfg`, or runtime configuration.
- Test the matrix: `--no-default-features`, each feature alone, and `--all-features`. `cargo hack` can automate this if the project uses it.

Inspect with:

```bash
cargo tree -e features -i serde
cargo tree -e features
cargo tree -d          # duplicate versions
```

## Profiles

Built-in profiles and defaults (Cargo Book, 2026-12-08):

| Setting | `dev` | `release` |
|---|---|---|
| `opt-level` | 0 | 3 |
| `debug` | true | false |
| `debug-assertions` | true | false |
| `overflow-checks` | true | false |
| `lto` | false | false |
| `panic` | unwind | unwind |
| `incremental` | true | false |
| `codegen-units` | 256 | 16 |

- `cargo test` uses the `test` profile (inherits `dev`); `cargo bench` uses `bench` (inherits `release`).
- Profiles apply workspace-wide; settings in dependencies are ignored.
- `[profile.dev.package."*"]` can optimise dependencies while keeping your crate fast to rebuild.
- `overflow-checks = true` in release trades speed for defined panic behaviour. Decide explicitly.
- `panic = "abort"` is not used by tests, benches, build scripts or proc macros.
- Custom profiles need `inherits`; output goes to `target/<profile-name>/`.

Changing a profile changes what you are testing. Record which profile produced each result.

## Lockfile policy

- Binaries, applications and services: commit `Cargo.lock`, build releases with `--locked`.
- Libraries: convention is to omit it, but CI should resolve and test a graph; a `--locked` CI job with a committed lockfile is also valid if the policy says so.
- `cargo update` is a reviewed change: read the diff, check MSRV and advisories, and test.
- `cargo update --precise <version>` pins one package temporarily or permanently.
- `--offline` requires the full cache or vendored sources; `cargo vendor` plus source replacement makes builds hermetic.

## Useful commands

```bash
cargo metadata --no-deps --format-version 1
cargo tree -e features -i <crate>
cargo tree -d
cargo tree --target all
cargo build --workspace --all-targets --locked
cargo test --workspace --locked
cargo publish --dry-run          # for libraries
```
