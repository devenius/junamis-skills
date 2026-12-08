---
name: rust-tooling
description: "Use when Rust work is really about the build: Cargo workspaces, features or profiles; clippy and rustfmt gates; dependency and MSRV policy; cross-compilation targets and linkers; cargo test versus nextest; or making a release build reproducible. Diagnoses resolution drift, feature unification, toolchain mismatch and artifact differences with the project's own commands."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rust
  category: languages
  kind: capability
---

# Rust tooling

## Purpose and activation

Use this skill to make a Rust build explainable and repeatable: the same manifest, lockfile, toolchain and target produce the same result locally, in CI and in the container.

The outcome is a build configuration or diagnosis that names the toolchain, resolver, feature set, profile, target and test runner, and proves the result with commands rather than assumptions.

Activate when:

- a workspace member, resolver or feature layout must be chosen or repaired;
- a dependency is enabled in one build and not another;
- clippy or rustfmt passes locally but fails in CI (or the reverse);
- MSRV fails after a dependency update;
- a binary must be built for another target or linked against native code;
- tests pass under `cargo test` but behave differently under nextest;
- two clean release builds differ, or a container build pulls a different dependency version.

Deactivate when the problem is a language error (`rust-language`) or task lifetime (`rust-async`).

## When not to use

- **Ownership, traits, errors, enums or smart pointers:** use `rust-language`.
- **Futures, runtime behaviour, cancellation or backpressure:** use `rust-async`.
- **General test strategy, coverage policy or risk model:** use `testing` or `testing-*`; this skill covers the Rust runner and its configuration.
- **CI/CD platform, container orchestration or deployment:** use `devops-*`, `docker` or `kubernetes`.
- **Supply-chain incident response or secret handling:** use `security-*`; this skill covers dependency policy and lockfile hygiene.
- **A web framework's build integration:** use `rust-web` or `rust-web-*` (planned).
- **General engineering process:** use `software-engineering`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `rustc --version --verbose`, `cargo --version`, `rustup show`, `rust-toolchain.toml` (channel, components, targets, profile) |
| Workspace | Root `Cargo.toml`: members, exclude, `resolver`, `[workspace.package]`, `[workspace.dependencies]`; virtual versus root package |
| Editions/MSRV | Per-package `edition`, `rust-version`; inheritance; documented policy |
| Resolver | `resolver = "1" | "2" | "3"` at workspace root; edition default (2024 → 3) |
| Features | Every `[features]` table, `default`, optional dependencies, `default-features = false`, `dep:` and `pkg/feature` syntax |
| Profiles | `[profile.dev]`, `release`, `test`, `bench`, custom profiles, `build-override`, `package."*"`; `overflow-checks`, `lto`, `codegen-units`, `panic`, `strip` |
| Dependencies | `Cargo.lock`, `cargo tree`, duplicates (`cargo tree -d`), git/path patches, yanked versions |
| Targets | `rustup target list --installed`, `.cargo/config.toml` linker/rustflags, `build.rs`, `links` keys, sysroot or SDK needs |
| Tests | `cargo test` versus `cargo nextest run`, doctests, integration tests, benches, feature matrices in CI |
| Reproducibility | `--locked`, `--offline`, `SOURCE_DATE_EPOCH`, `--remap-path-prefix`, vendoring, container base image, target directory |
| Acceptance | The observable guarantee: identical artifact hash, a green MSRV job, a feature matrix that compiles, a target binary that runs |

At authoring time (2026-12-08) Rust stable is 1.100.1, the current edition is Rust 2024, cargo-nextest is 0.9.152 (2026-11-13), Tokio is 1.54.1. Do not assume these are installed.

## Workflow

1. **Restate the build guarantee.** "The release binary for x86_64-unknown-linux-musl is byte-identical across two clean builds" or "the workspace compiles with every feature combination in the matrix".
2. **Discover.** Complete the table. Record the active toolchain and the CI toolchain separately.
3. **Reproduce.** Run the exact failing command with `--locked` where the lockfile is authoritative. Save the log.
4. **Classify.** Use the table below: resolution, feature unification, profile, toolchain/MSRV, target/linker, test runner, or reproducibility.
5. **Change one knob.** Edit one manifest or config setting, then re-run the same command. Do not combine an edition bump with a dependency bump.
6. **Verify across the matrix.** Build the feature combinations, the MSRV toolchain and the target that matter. Record what was not built.
7. **Report.** State toolchain, resolver, features, profile, target, the diff, evidence and gaps.

### Failure classification

| Class | Evidence | Typical fix |
|---|---|---|
| Resolution drift | Lockfile changes between machines; yanked/patched version | Commit `Cargo.lock`, use `--locked`, `cargo update --precise`, remove path patches from release builds |
| Feature unification | Dependency feature appears only in some build | Inspect `cargo tree -e features`; restructure features; avoid behaviour-changing features |
| Profile mismatch | Dev fast but release overflows or behaves differently | Decide `overflow-checks`, `debug-assertions`, `lto`, `panic`; test the profile you ship |
| Toolchain/MSRV | `rust-version` error; API missing on the MSRV job | Pin `rust-toolchain.toml`; test the floor; raise MSRV deliberately |
| Target/linker | Host builds, target fails to link | Install target and linker; configure `.cargo/config.toml`; verify with `file` |
| Test runner | nextest misses doctests or behaves differently | Run `cargo test --doc` separately; check nextest filters and config |
| Reproducibility | Hashes differ | `--locked`, same toolchain, remap paths, pin base image, compare with `diffoscope` or hashes |

## Correctness, security and operations

- **The lockfile is part of the build.** Commit it for binaries, applications and workspaces that ship; build releases with `--locked`. Libraries conventionally do not commit it, but CI should still test a resolved graph.
- **Features are additive and unified.** Cargo builds a dependency with the union of features requested by all selected packages. Never use a feature to switch between mutually exclusive behaviours; use `cfg`, separate crates or runtime config. Use `dep:` to avoid implicit features.
- **Resolver version changes the graph.** Resolver 2 stops unifying features in several situations; resolver 3 (edition 2024 default) also makes dependency selection MSRV-aware. A resolver bump is a build change, not a cosmetic one.
- **Profiles change program semantics.** `overflow-checks`, `debug-assertions` and `panic` differ between dev and release. Test with the profile you ship, and state which one produced the evidence.
- **MSRV is tested, not declared.** `rust-version` is a floor Cargo checks; only a job on that toolchain proves it. `cargo add` respects it, but transitive dependencies can still raise the effective floor.
- **Clippy is a gate, not a style opinion.** Run `cargo clippy --all-targets -- -D warnings` or the project's configured lint set. The Clippy book recommends Cargo's `build.warnings = "deny"` (Cargo 1.97+) over `-D warnings` for cache reasons. Allow a lint with a reason, not globally.
- **Formatting is mechanical.** `cargo fmt --all -- --check` in CI. Rust 2024 also has rustfmt style editions; confirm `style_edition` if formatting differs by edition.
- **Cross-compilation is a toolchain problem.** `rustup target add <triple>`, a linker for that target, and often a sysroot/SDK. `build.rs` may probe the host and silently produce the wrong artifact; inspect its output.
- **FFI changes the build.** `links` keys prevent duplicate native libraries; `bindgen` needs a C toolchain; `cc` compiles C. Verify the ABI and the final binary's dependencies (`ldd`, `otool`, `dumpbin`).
- **Reproducibility requires control of inputs.** Same toolchain, same lockfile, same target, same profile, same environment, path remapping, and a pinned container. Record which inputs are not controlled.
- **Supply chain:** review new dependencies, keep lockfile diffs reviewable, run `cargo audit`/`cargo deny` if configured, avoid unpinned git sources, and treat `build.rs` as executable code with the same trust as the crate.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| CI resolves a different graph | `Cargo.lock` diff or `--locked` error | Commit the lockfile; remove local patches; use the same toolchain |
| Feature enabled only in tests | `cargo tree -e features` differs by command | Make the feature additive; test the matrix; avoid dev-dependency feature bleed |
| Release-only overflow | Debug passes, release wraps | Enable `overflow-checks` for that profile or use checked arithmetic |
| MSRV break after `cargo update` | MSRV CI job fails | `cargo update --precise` to a compatible version, or raise MSRV with a policy decision |
| Target link error | `linker not found` or unresolved symbols | Install target + linker + native deps; set linker in config; verify artifact |
| clippy differs locally/CI | Different toolchain or lint config | Pin the toolchain; share `clippy.toml`/lint attributes; run the same command |
| nextest skips doctests | nextest output lacks doctests | Run `cargo test --doc` as a separate step |
| Non-reproducible binary | Hash differs across clean builds | Compare `cargo build --release --locked` outputs; remap paths; pin image and toolchain |
| Workspace member silently excluded | `cargo metadata` list differs from expectation | Fix `members`/`exclude`; run `--workspace` explicitly |

When a target, linker, toolchain or registry is unavailable, stop and report the exact command. Never claim a build, test, clippy run or hash comparison passed when it was not executed.

## Verification and completion criteria

```bash
rustc --version --verbose
cargo --version
rustup show
cargo metadata --no-deps --format-version 1
cargo check --workspace --all-targets --locked
cargo test --workspace --locked
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo fmt --all -- --check
cargo tree -e features -i <crate>
# runner evidence, when nextest is the project standard
cargo nextest run --workspace --locked
cargo test --doc
# target and reproducibility evidence, when in scope
cargo build --release --locked --target <triple>
sha256sum target/<triple>/release/<artifact>
```

Complete when:

- toolchain, resolver, edition, MSRV, features, profile and target are recorded;
- the failing command is reproduced and the failure class is named;
- exactly one configuration knob was changed at a time, with the before/after command;
- the relevant feature matrix and MSRV job are built or explicitly listed as not run;
- the target artifact is verified for architecture and linkage, or the missing target is named;
- reproducibility evidence is a hash comparison, not an assumption;
- remaining risk and the next check are listed.

## Related first-party skills

- `rust` — family entry: routing and cross-cutting discovery.
- `rust-language` — compiler errors and type-level design that the build surfaces.
- `rust-async` — runtime features, task lifetime and test timeouts that the build must enable.
- `rust-web`, `rust-web-*` (planned) — framework build integration and deployment shape.
- `testing`, `testing-*` — test strategy, integration topology and coverage.
- `devops-*`, `docker`, `kubernetes` — pipelines, images and rollout; this skill prepares the artifact.
- `security`, `security-*` — supply-chain and secret-handling policy.
- `software-engineering` — change discipline and review.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Rust or Cargo entry as of 2026-12-08. The Cargo Book, Clippy documentation, rustc book and nextest documentation are the authorities. Nothing is bundled or silently applied.

## Sources

- Rust release notes: 1.100.1 (2026-11-27). Accessed 2026-12-08. https://doc.rust-lang.org/stable/releases.html
- Cargo Book: dependency resolution and resolver versions. Accessed 2026-12-08. https://doc.rust-lang.org/cargo/reference/resolver.html
- Cargo Book: profiles and defaults. Accessed 2026-12-08. https://doc.rust-lang.org/cargo/reference/profiles.html
- Cargo Book: `rust-version`. Accessed 2026-12-08. https://doc.rust-lang.org/cargo/reference/rust-version.html
- Clippy documentation: usage, lint groups, denying warnings in CI. Accessed 2026-12-08. https://doc.rust-lang.org/clippy/usage.html
- cargo-nextest changelog: 0.9.152 (2026-11-13). Accessed 2026-12-08. https://nexte.st/changelog/
- cargo-nextest installation: pre-built binaries and supported platforms. Accessed 2026-12-08. https://nexte.st/docs/installation/pre-built-binaries/
- The Rust Edition Guide: Cargo resolver and edition changes. Accessed 2026-12-08. https://doc.rust-lang.org/edition-guide/
- Tokio on crates.io: 1.54.1, MSRV 1.85. Accessed 2026-12-08. https://crates.io/crates/tokio

## Reference map

| File | Load when |
|---|---|
| [Cargo workspaces, features and profiles](references/cargo.md) | Designing a workspace, debugging feature unification, or choosing profile settings |
| [Quality gates, tests and builds](references/quality-and-builds.md) | Setting up clippy/rustfmt, choosing test runners, cross-compiling, or making a build reproducible |
| [Failure modes](references/failure-modes.md) | Diagnosing a resolution, feature, MSRV, linker or reproducibility failure |
| [Sources](references/sources.md) | Checking which Cargo or rustc page supports a claim, or recording versions |
