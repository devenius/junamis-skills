# Failure modes and recovery

## Build and toolchain

| Symptom | Likely cause | Recovery |
|---|---|---|
| `package requires rustc 1.xx or newer` | Declared `rust-version` is above the active compiler | Use the project toolchain, or raise the floor deliberately and update CI |
| Feature works locally, fails on MSRV | A dependency or std API needs a newer compiler | `cargo tree` on the MSRV toolchain; pin or replace the dependency; do not silently raise MSRV |
| `failed to select a version` after editing a manifest | Conflicting requirements or a yanked version | Read the full resolver message; `cargo tree -i <crate>`; relax the narrowest requirement |
| Two versions of a crate in the graph | SemVer-incompatible requirements | `cargo tree -d`; unify if possible, otherwise keep them apart and avoid passing types across the boundary |
| Link error only for a cross target | No linker or missing native library | Install the target and the correct linker; configure `.cargo/config.toml`; verify with `file` |

## Borrow checker and lifetimes

| Symptom | Likely cause | Recovery |
|---|---|---|
| `cannot borrow as mutable because it is also borrowed as immutable` | Overlapping borrows | End the shared borrow earlier; split the struct; copy the small value |
| `borrowed value does not live long enough` | Returned reference points at a local | Return owned data, take the owner as a parameter, or restructure the API |
| `cannot move out of ... which is behind a shared reference` | Trying to move through `&` | Clone, use `Option::take`, or take ownership by value |
| Lifetime bound needed on an associated type | Trait design under-specifies the relation | Add a precise `where` clause; avoid `'static` as a shortcut |
| Closure borrows too much | Capture mode inferred from use | Use a `move` closure or explicitly borrow the needed fields first |

Do not answer a borrow error with `unsafe` or an unconditional `clone()` before identifying which borrow is live and why.

## Async

| Symptom | Likely cause | Recovery |
|---|---|---|
| `future cannot be sent between threads safely` | Non-`Send` value held across `.await` | Scope the value so it drops before the await; use a `Send` alternative; use a local runtime only with justification |
| `borrowed data escapes outside of ...` / `'static` required | Spawned task borrows a local | Use `move` and owned data, `Arc` for sharing, or structured concurrency with `join`
| Task never finishes | Waiting on a future that is never woken | Add `timeout`; inspect for blocking calls; check channel senders |
| Cancelled work continues | Cancellation is drop-based and a detached task owns the work | Keep the `JoinHandle`, use a cancellation token, or abort and await |
| Memory grows under load | Unbounded channel or unbounded spawn | Bound the queue and the concurrency; apply backpressure |
| `Cannot start a runtime from within a runtime` | `block_on` inside async context | Await instead; use `spawn_blocking` for blocking work |

## Unsafe and FFI

- Run Miri on unsafe code where the target and dependencies allow it: `rustup +nightly component add miri`, then `cargo miri test`. Miri is an interpreter, not a proof: it can miss bugs in other executions, does not support most platform APIs or FFI, and cannot establish soundness.
- Use `-Zmiri-tree-borrows` only as an experiment; the aliasing model is not final.
- Keep every `unsafe` block small and attach a `// SAFETY:` comment naming the invariants. In edition 2024, `unsafe extern` blocks are required and `unsafe_op_in_unsafe_fn` warns.
- For FFI, check ABI, nullability, ownership of returned pointers, panic across the boundary (`catch_unwind` or `extern "C"` abort behaviour), and who frees what.

## Reporting

When blocked, report: the exact command, the toolchain, the full error class, what you changed, what you verified, and what remains. Never state that a check passed if it was not run. Distinguish "not run", "failed" and "passed".
