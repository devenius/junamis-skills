# Tooling failure modes

## Dependency resolution

| Symptom | Cause | Recovery |
|---|---|---|
| `the lock file needs to be updated but --locked was passed` | Manifest changed without updating the lockfile | Run without `--locked`, review the diff, commit it |
| `failed to select a version for ...` | Conflicting requirements, yanked version, or missing feature | Read the full message; `cargo tree -i <crate>`; relax or pin the narrowest requirement |
| Two incompatible versions of a crate | SemVer-incompatible requirements | `cargo tree -d`; unify if possible; otherwise isolate types |
| Build works only on one machine | Path/git patch in the manifest | Remove or gate the patch; build from registry versions |
| CI cannot reach a private registry | Credentials or source replacement | Configure the registry in CI secrets/config; `cargo vendor` for hermetic builds |

## Features

| Symptom | Cause | Recovery |
|---|---|---|
| A dependency feature appears only in release/test | Feature unification across selected packages | `cargo tree -e features`; restructure features; test the matrix |
| `--all-features` fails but normal build works | Mutually exclusive features | Remove the exclusivity; use separate crates or cfg |
| Optional dependency enabled unexpectedly | Another package enables it | Find the activator with `cargo tree -e features -i`; use `dep:` and `default-features = false` deliberately |
| Binary grows after a small change | Default features of a dependency | Audit defaults; disable and add what you need |

## Toolchain and MSRV

| Symptom | Cause | Recovery |
|---|---|---|
| `package requires rustc 1.xx or newer` | `rust-version` above the active toolchain | Use the project toolchain; or raise MSRV deliberately |
| MSRV job fails after `cargo update` | Dependency raised its MSRV | `cargo update --precise` an older compatible version, or raise MSRV with a policy decision |
| New lint appears in CI | Clippy/rustc updated | Fix or narrowly allow with a reason; pin the toolchain if the project requires it |
| `rustfmt` reformats unrelated code | Style edition or configuration change | Check `style_edition`; format in a separate commit |
| Component missing | `clippy`, `rustfmt` or `miri` not installed for that toolchain | `rustup component add` for the exact toolchain |

## Targets and linking

| Symptom | Cause | Recovery |
|---|---|---|
| `can't find crate for std` | Target not installed | `rustup target add <triple>` |
| `linker not found` | No cross linker | Install it; set `[target.<triple>] linker` in `.cargo/config.toml` |
| Undefined native symbols | Missing library or wrong sysroot | Install the library/SDK; set `PKG_CONFIG_*`; inspect `build.rs` |
| Binary runs on host, not target | Wrong triple or host build | Check `file`; pass `--target` explicitly |
| Duplicate native library | `links` conflict | Keep one version; inspect the tree |

## Tests and reproducibility

| Symptom | Cause | Recovery |
|---|---|---|
| nextest misses doctests | nextest does not run them on stable | `cargo test --doc` separately |
| Test passes alone, fails in the suite | Shared state, ports, env, filesystem | Isolate resources; serialise or use per-test temp dirs |
| Flaky timing test | Real time and scheduler | Paused time, generous timeouts, retries only with justification |
| Hash differs between builds | Path, timestamp, toolchain, environment | Pin all inputs; remap paths; compare with `diffoscope` |
| Container build differs from local | Different base image or toolchain | Pin the image and toolchain; build with `--locked` |

## Reporting

Report the exact command, toolchain, manifest change, full error class, what was verified and what was not. Distinguish "not run", "failed" and "passed". Never claim a matrix, MSRV job or hash comparison ran without output.
