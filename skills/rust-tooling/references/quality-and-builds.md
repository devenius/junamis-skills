# Quality gates, test runners and reproducible builds

## Formatting

```bash
cargo fmt --all -- --check     # CI
cargo fmt --all               # local
```

- `rustfmt.toml` or `.rustfmt.toml` holds configuration. Edition 2024 introduced **style editions**, so formatting can differ by edition even with the same rustfmt version. Check `style_edition` before "fixing" a diff.
- Format is not a correctness gate; do not mix a whole-file reformat into a behavioural change.

## Clippy

```bash
cargo clippy --workspace --all-targets -- -D warnings
# or, recommended by the Clippy book on Cargo 1.97+
CARGO_BUILD_WARNINGS=deny cargo clippy
```

- Default lints are `clippy::all`. `pedantic` is opinionated but usable; `restriction` should be cherry-picked, not enabled wholesale.
- `#[allow(clippy::lint)]` needs a nearby reason. Prefer a narrow allow over a crate-wide one.
- Clippy is tied to the toolchain: pin it or accept that new lints appear on update.
- `clippy.toml` configures MSRV and thresholds; `incompatible_msrv` uses `rust-version`.

## Tests

| Runner | Runs | Does not run |
|---|---|---|
| `cargo test` | Unit tests, integration tests, doctests | (nothing standard) |
| `cargo nextest run` | Unit and integration tests with process-per-test | Doctests on stable |

- nextest gives per-test isolation, better output and retries; run `cargo test --doc` separately.
- `#[tokio::test]` for async tests; `start_paused = true` for timer tests.
- Integration tests live in `tests/` and use the crate as an external user would.
- Property tests (`proptest`, `quickcheck`), compile-fail tests (`trybuild`) and fuzzing are separate tools; do not claim they ran unless they did.
- Run the feature matrix and the MSRV toolchain if the project claims them.

## Cross-compilation

```bash
rustup target add aarch64-unknown-linux-gnu
```

```toml
# .cargo/config.toml
[target.aarch64-unknown-linux-gnu]
linker = "aarch64-linux-gnu-gcc"
```

- A target needs its standard library (rustup) and a linker plus native libraries (system/SDK).
- `build.rs` often probes the host; read its output to see whether it actually targeted the requested platform.
- Static versus dynamic linking changes what the artifact needs at runtime. A "static" binary may still need CA roots, timezone data or glibc.
- Verify the result: `file target/<triple>/release/<artifact>`, then run it on the target or under an emulator if available.

## FFI and native code

- `build.rs` runs arbitrary code with your privileges; review it.
- `cc` compiles C, `bindgen` generates Rust bindings from headers, `cbindgen` generates C headers from Rust.
- `links` keys prevent two crates from linking the same native library.
- Check ABI (`extern "C"`), nullability, ownership of pointers, panic across the boundary, and thread-safety.
- Edition 2024 requires `unsafe extern` blocks and warns on `unsafe_op_in_unsafe_fn`.
- Verify what the binary links: `ldd` (Linux), `otool -L` (macOS), `dumpbin /dependents` (Windows).

## Reproducible builds

Inputs to control:

- toolchain (exact version, `rust-toolchain.toml`),
- `Cargo.lock` and `--locked`,
- target triple and profile,
- feature selection and environment variables that enable cfg,
- path remapping (`RUSTFLAGS="--remap-path-prefix=$PWD=/build"`),
- container image and system libraries,
- any environment variables your build scripts consume (for example `SOURCE_DATE_EPOCH`), pinned explicitly.

Procedure:

```bash
cargo clean
cargo build --release --locked
sha256sum target/release/<artifact>
cargo clean
cargo build --release --locked
sha256sum target/release/<artifact>
```

If hashes differ, compare with `diffoscope` or `cmp` and identify embedded paths, timestamps, build IDs or nondeterministic codegen. Do not claim reproducibility from one build.

## Verification checklist

- [ ] `cargo fmt --check` and clippy with the project's lint level
- [ ] `cargo test` or `nextest` plus `cargo test --doc`
- [ ] feature matrix and MSRV job (or explicitly not run)
- [ ] target artifact built and inspected
- [ ] FFI linkage and safety reviewed
- [ ] release hash comparison recorded with the toolchain
