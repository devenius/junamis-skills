---
name: rust
description: "Use when a Rust task is broad or mixed: choosing between language design, async runtime work and Cargo/build work, or when a failure crosses ownership, task and toolchain boundaries. Family entry point that discovers the toolchain, edition, MSRV and crate layout, applies cross-cutting Rust rules, and routes to rust-language, rust-async or rust-tooling without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rust
  category: languages
  kind: language
---

# Rust

## Purpose and activation

Use Rust to build programs whose memory safety, thread safety and build behaviour can be reproduced from the manifest, toolchain and command line. This family connects concerns that are usually learned separately: the ownership and trait model, the lifetime of asynchronous work, and the Cargo path that turns source into a verified artifact.

The outcome is a scoped decision or change that names the Rust version, edition, MSRV and crate boundary, selects the matching capability, and is verified with the project's own commands. Version-dependent claims are gated on discovery, never on memory of a default.

Activate when:

- the task names Rust but not a specific concern ("review this crate", "make this idiomatic", "why does this not compile");
- several concerns interact — an ownership error inside an async task that is also built with the wrong feature set;
- a new crate, workspace member or module boundary must be chosen;
- the same symptom could be language, async or tooling (code compiles locally but the release build or MSRV job fails);
- a review must separate a language guarantee from a runtime or build assumption.

Deactivate once the task resolves to one concern; load that capability directly instead of carrying the whole family.

## When not to use

- **Ownership, borrowing, lifetimes, traits, generics, enums, errors, interior mutability or smart pointers:** use `rust-language`.
- **Futures, Tokio runtime, `Send`/`'static` bounds, pinning, cancellation, channels, backpressure or `select!`:** use `rust-async`.
- **Cargo workspaces, features, profiles, clippy, rustfmt, MSRV policy, cross-compilation, test runners or reproducible builds:** use `rust-tooling`.
- **HTTP routing, extractors, middleware or a Rust web framework:** use `rust-web` or `rust-web-*` (planned). If absent, apply general service rules and record the gap; do not present planned guidance as implemented.
- **Schema, query plans, transactions or migrations:** use `database` or `database-*`; this family only shapes the Rust-side data access.
- **Test strategy beyond Rust's runner:** use `testing` or `testing-*`.
- **Container platform, orchestration, pipeline or rollout:** use `docker`, `kubernetes` or `devops-*`.
- **A general refactor, review or delivery decision:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise and roll back with `reliability-*` first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Toolchain | `rustc --version --verbose`; `cargo --version`; `rustup show`; `rust-toolchain.toml` (`channel`, `components`, `targets`, `profile`); any `+toolchain` override. Record CI and container toolchains separately. |
| Edition | `edition` in each `Cargo.toml`: 2015, 2018, 2021 or 2024. Edition changes parsing and some semantics; it is not the compiler version. |
| MSRV | `rust-version` in the manifest, workspace inheritance, and the documented policy. It is a compatibility floor, not the version you happen to have. |
| Workspace | Root `Cargo.toml`: `[workspace]` `members`, `exclude`, `resolver`, `[workspace.package]`, `[workspace.dependencies]`. List every member and its role. |
| Dependencies | `Cargo.lock` (committed for binaries), feature selections, `default-features`, path and git patches, duplicated major versions from `cargo tree -d`. |
| Layout | Library versus binary targets, `src/lib.rs` and `src/main.rs`, `build.rs`, `tests/`, `benches/`, examples, proc-macro crates, `#[cfg]`-gated modules. |
| Async | Runtime crate and version, `#[tokio::main]` flavour, feature flags (`rt-multi-thread`, `macros`, `time`, `sync`, `net`), other runtimes in the dependency tree. |
| Unsafe/FFI | `unsafe` blocks, `extern` blocks, `build.rs` native linking, `links` keys, `bindgen`/`cbindgen` outputs, sanitizer or Miri jobs. |
| Commands | Exact `cargo build`, `check`, `test`, `clippy`, `fmt --check` invocations, feature matrices and targets used in CI; the current result on an unmodified tree. |
| Acceptance | The observable guarantee: a failing test, a reproducible build, a clean clippy run, an MSRV job that passes, a binary that starts in the target image. |

At authoring time (2026-12-08) Rust 1.100.1 is the latest stable release (2026-11-27), and the Rust Project supports only the latest release, with a new stable every six weeks. The current edition is Rust 2024, stable since Rust 1.85.0 (2025-02-20); the 2015, 2018 and 2021 editions remain supported and interoperate. Tokio's latest release is 1.54.1 (2026-10-21) with an MSRV of 1.85 for the 1.54 line. Do not assume any of these is installed.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed. "The service must shut down within 10 seconds of SIGTERM without dropping in-flight requests" is an outcome.
2. **Discover the toolchain and manifest.** Complete the table. Capture a baseline `cargo check`, `cargo test` and `cargo clippy` with the project's own commands before editing.
3. **Classify the failure.** Use the table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository is written in Rust.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, async and build changes separate where possible so each can be verified.
6. **Verify at the real edge.** Run the project's check, tests and clippy; build the real target with the real features; add Miri only for unsafe code and name what it did not cover.
7. **Report.** State the toolchain, edition, MSRV and workspace facts, the failure class, the selected child (or fallback), the evidence produced, and what remains unverified.

### Failure-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Language semantics | Borrow-checker error, lifetime annotation, trait bound or object-safety problem, error type that loses cause, surprising enum match | `rust-language` | Simpler ownership shape, smaller trait, precise bound, typed error, regression test |
| Async/runtime | Task hangs, `future is not Send`, `'static` error, lost cancellation, blocking in async, unbounded queue growth | `rust-async` | Owned task lifetime, cancellation path, bounded channel, `spawn_blocking`, timeout test |
| Build/tooling | Feature unification surprises, workspace resolution drift, clippy/fmt gate, MSRV failure, target link error, non-reproducible artifact | `rust-tooling` | Pinned toolchain, feature matrix, profile, cross target, reproducible build evidence |
| Web application | Routing, extractors, middleware order, connection limits dominate | `rust-web` / `rust-web-*` (planned) | Framework design; otherwise apply general service rules and record the gap |
| Data access | Query shape, transaction boundary or migration is the cause | `database-*` | Delegate the data decision; keep the Rust seam thin |
| General engineering | The defect is process, review or refactoring discipline, not Rust | `software-engineering` | Hand off; do not invent a Rust-specific cause |

If a child is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security and operations

- **The type system is the first test.** Prefer a representation that makes the invalid state unrepresentable (newtype, enum with data) over a runtime check that must be remembered. Do not silence a borrow error with `clone()` or `unsafe` before understanding which owner is wrong.
- **Unsafe is a proof obligation.** Every `unsafe` block needs a written safety comment naming the invariants, a small surface, and a test or Miri run that exercises it. Safe wrappers must be sound for arbitrary safe callers, not just for the current call sites.
- **Errors carry context without leaking secrets.** Use `Result`, not `panic!`, for recoverable failure; keep error chains; redact credentials and personal data before logging or returning an error.
- **Async work needs an owner and an exit.** A spawned task must be cancellable or joinable; dropping a `JoinHandle` detaches it. Unbounded queues and unbounded `spawn` in a request path are memory leaks under load.
- **Blocking work must leave the async worker.** File I/O, CPU-heavy work, and blocking locks belong in `spawn_blocking` or a dedicated thread, not on the runtime worker.
- **Features are additive and unified.** Enabling a feature for one workspace member can enable it for all builds of a shared dependency. Never use features for mutually exclusive behaviour; use `cfg` or separate crates.
- **MSRV is tested, not declared.** A `rust-version` field is advisory to users and to the resolver; only a CI job on that toolchain proves the crate builds there.
- **Pin the toolchain for reproducibility.** Commit `Cargo.lock` for binaries and applications, use `rust-toolchain.toml` for the expected channel and components, and build releases with `--locked`.
- **Treat dependencies as supply chain.** Review added crates, keep the lockfile diff visible, run the project's audit tooling if present (`cargo audit`, `cargo deny`), and avoid git dependencies without a pinned revision.
- **Measure before optimising.** Use `cargo bench`, `perf`, or the project's benchmark harness and state the method. Never report a speed-up that was not measured.

Version-dependent advice: edition-gated syntax and semantics, `let`-chain support, RPIT lifetime capture, temporary scopes, `unsafe extern` requirements, `unsafe_op_in_unsafe_fn`, resolver defaults, async closures, and std APIs all depend on the compiler and edition. Confirm both.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Toolchain differs from the manifest's expectation | Build uses features the MSRV cannot have, or `rust-version` error | Read `rust-toolchain.toml`, `rust-version` and CI; align deliberately; do not silently raise MSRV |
| Edition migration changes behaviour | Code compiles but drop order or temporaries differ | Read the edition guide section for the change; keep behaviour with an explicit scope or adopt the new semantics intentionally |
| Feature unification surprise | A dependency gains a feature only in a release/workspace build | Inspect `cargo tree -e features`; restructure features; avoid global behaviour switches |
| Async task never completes | Hang with no progress or a stuck `JoinHandle` | Add timeouts and cancellation; find the unready future; check for blocking calls on the worker |
| `future is not Send` | Error at `tokio::spawn` | Find the non-`Send` value held across `.await`; scope it, replace it, or use `spawn_local` on a local runtime with justification |
| `borrowed value does not live long enough` | Borrow-checker diagnostic | Shorten the borrow, move ownership, or restructure the API; do not immediately `clone` |
| Unsafe code passes tests but is unsound | No Miri/sanitizer coverage, or hidden aliasing | Reduce the unsafe surface, document invariants, run Miri on the target that supports it, add edge-case tests |
| Cross-compilation link failure | Host builds, target does not | Install the target, set the correct linker in `.cargo/config.toml`, and verify the artifact architecture |
| Non-reproducible release | Two clean builds differ | Build with `--locked`, pin the toolchain, remove path leakage, compare hashes and record what differed |
| Broad refactor for a narrow defect | Diff touches unrelated modules and cannot be verified | Bound the change; keep behaviour with a characterization test |

When a toolchain, target, native library or runtime is unavailable, stop and report the blocker with the exact command attempted. Never claim a build, test, clippy run, Miri run or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
rustc --version --verbose
cargo --version
rustup show
cargo metadata --no-deps --format-version 1
cargo check --workspace --all-targets
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo fmt --all -- --check
# release and reproducibility evidence, when in scope
cargo build --release --locked
# unsafe evidence, when in scope and on a supported target
cargo +nightly miri test
```

Complete when:

- the toolchain, edition, MSRV, workspace members and active features are recorded;
- the failure class is named and the selected child (or fallback) is justified;
- the project's check, tests and clippy pass with the recorded toolchain, or failures are reported;
- async work has a cancellation or timeout test when the change touches task lifetime;
- unsafe work has a documented invariant and a Miri or targeted test result, or the gap is named;
- the real target artifact builds, or the missing target is named;
- version-gated advice cites the compiler and edition that support it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are independently selectable; never require all of them. The family entry is advisory, not a transitive dependency.

- `rust-language` — ownership, borrowing, lifetimes, traits, generics, enums and matching, error types, interior mutability and smart pointers.
- `rust-async` — futures and polling, Tokio runtime, `Send`/`'static`, pinning, cancellation, blocking work, channels, backpressure and `select`/timeouts.
- `rust-tooling` — Cargo workspaces, features and profiles, clippy/rustfmt, dependency and MSRV policy, cross-compilation, `cargo test`/nextest and reproducibility.
- `rust-web` and `rust-web-*` (planned) — HTTP routing, middleware and framework-specific behaviour. Load only if present.
- `database`, `database-*` — schema, query and transaction decisions behind the Rust data layer.
- `testing`, `testing-*` — test strategy, integration topology and risk-based coverage.
- `software-engineering`, `software-engineering-code-review` — general change and review discipline.
- `security`, `security-*` — threat modelling, secret handling and supply-chain policy.
- `devops-*`, `docker`, `kubernetes` — pipeline, image and rollout mechanics.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Rust entry as of 2026-12-08. The Rust Book, Rust Reference, Cargo Book, Clippy documentation and Tokio documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Rust release notes: 1.100.1 (2026-11-27), 1.100.0 (2026-11-12). Accessed 2026-12-08. https://doc.rust-lang.org/stable/releases.html
- Rust release blog index and release metadata. Accessed 2026-12-08. https://blog.rust-lang.org/releases.json
- The Rust Edition Guide: editions 2015/2018/2021/2024; Rust 2024 released in 1.85.0. Accessed 2026-12-08. https://doc.rust-lang.org/edition-guide/
- Announcing Rust 1.85.0 and Rust 2024 (2025-02-20). Accessed 2026-12-08. https://blog.rust-lang.org/2025/02/20/Rust-1.85.0
- The Rust Programming Language, Appendix E: Editions. Accessed 2026-12-08. https://doc.rust-lang.org/stable/book/appendix-05-editions.html
- The Cargo Book: dependency resolution and resolver versions 1/2/3. Accessed 2026-12-08. https://doc.rust-lang.org/cargo/reference/resolver.html
- The Cargo Book: `rust-version`. Accessed 2026-12-08. https://doc.rust-lang.org/cargo/reference/rust-version.html
- Tokio on crates.io: 1.54.1, MSRV 1.85, LTS lines 1.51.x and 1.53.x. Accessed 2026-12-08. https://crates.io/crates/tokio
- Clippy documentation: usage and lint groups. Accessed 2026-12-08. https://doc.rust-lang.org/clippy/usage.html

## Reference map

| File | Load when |
|---|---|
| [Language model and routing](references/language-model.md) | Classifying a mixed task, choosing among the three children, or reviewing cross-cutting ownership, async and build decisions |
| [Toolchain, edition and MSRV](references/toolchain.md) | Establishing the compiler, edition, resolver and MSRV before recommending anything, or diagnosing a version-gated failure |
| [Failure modes](references/failure-modes.md) | Diagnosing a build, borrow, async or unsafe failure and deciding how to recover or report a blocker |
| [Sources](references/sources.md) | Checking which page, version or release note supports a claim, or recording discovery evidence |
