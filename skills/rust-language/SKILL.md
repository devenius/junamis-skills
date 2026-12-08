---
name: rust-language
description: "Use when Rust code is shaped by ownership, borrowing or lifetimes; when traits, generics or enum matching need design; when errors should be typed instead of stringly; or when interior mutability, smart pointers or edition semantics are the question. Explains what the compiler proves, how to satisfy it without unsafe shortcuts, and which edition changes behaviour."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rust
  category: languages
  kind: capability
---

# Rust language

## Purpose and activation

Use this skill to design and repair Rust's type-level model: who owns a value, how long a borrow lives, which trait bound expresses the requirement, how an enum encodes state, and how an error preserves its cause.

The outcome is code that compiles for a stated reason and keeps its invariants, not code that compiles because a `clone()` or `unsafe` silenced the diagnostic.

Activate when:

- the borrow checker rejects code and the fix is not obvious;
- a lifetime annotation, elision rule or `where` clause is the question;
- a trait is too large, not object-safe, or implemented in the wrong place;
- generics are over- or under-used, or an `impl Trait` return hides a needed bound;
- an enum/match should model state or the match is non-exhaustive;
- an error type loses its source, or `thiserror` versus `anyhow` is being chosen;
- `Cell`, `RefCell`, `Mutex`, `RwLock`, atomics or a smart pointer are being selected;
- edition 2015/2018/2021/2024 semantics change the meaning of existing code.

Deactivate when the question is really about task lifetime (`rust-async`), or Cargo/compiler configuration (`rust-tooling`).

## When not to use

- **Futures, Tokio, `Send`/`'static` across awaits, cancellation or channels:** use `rust-async`.
- **Cargo features, profiles, clippy configuration, MSRV or cross-compilation:** use `rust-tooling`.
- **HTTP framework types, extractors or middleware:** use `rust-web` or `rust-web-*` (planned).
- **Database schema, queries or transactions:** use `database` or `database-*`.
- **General architecture, review process or refactoring discipline:** use `software-engineering` or `software-engineering-code-review`.
- **A memory-safety incident in production:** stabilise first with `reliability-*`; then bring the unsafe invariant here.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Edition | `edition` per crate: 2015, 2018, 2021, 2024. Edition changes parsing, prelude, captures and temporary scopes. |
| Compiler | `rustc --version`; `rust-version` (MSRV). Some library APIs are newer than the edition. |
| Crate type | Library, binary, `no_std`, proc-macro, `cdylib`/FFI. `no_std` changes available traits and error types. |
| Style | Existing error strategy (`thiserror`, `anyhow`, hand-written enums, `Box<dyn Error>`), lint configuration, `#![deny(...)]`, module layout. |
| Unsafe | `unsafe` blocks, `extern` blocks, `#[repr(...)]`, raw pointers, `MaybeUninit`, `Pin` usage. |
| Dependencies | `thiserror`, `anyhow`, `serde`, `parking_lot`, `arc-swap`, `smallvec`, `bytes`, `pin-project`; their versions. |
| Tests | Unit tests, doctests, compile-fail tests (`trybuild`), Miri jobs, property tests. |
| Acceptance | The observable guarantee: a rejected invalid state at compile time, a typed error that preserves source, a benchmark or allocation bound. |

At authoring time (2026-12-08) Rust stable is 1.100.1 and the current edition is Rust 2024 (stable since 1.85.0). Four editions are supported and interoperate. Do not assume the installed compiler.

## Workflow

1. **Read the diagnostic, not just the line.** Note the error code (`E0502`, `E0597`, `E0277`, ...), the primary span, and the note that names the conflicting borrow or missing bound.
2. **Draw the ownership graph.** For the failing values: who creates, who owns, who borrows, for how long, and what ends the borrow.
3. **Choose the smallest structural fix.** Shorten the borrow → move ownership → return owned data → split the struct → narrow the trait → then, last, `clone()` or interior mutability.
4. **Model state with types.** Replace booleans and sentinel fields with an enum, or a typestate where the transition matters.
5. **Design the error boundary.** Library errors are enums with `source`; application boundaries use context-rich errors; never discard the cause.
6. **Verify.** `cargo check`, the failing test, clippy, and Miri for unsafe. Add a regression test that would fail before the change.
7. **Report.** State the diagnostic, the structural cause, the chosen fix, why it preserves invariants, and what is not covered.

### Decision points

| Question | Prefer | Use the alternative when |
|---|---|---|
| Borrow or own? | Borrow (`&T`/`&mut T`) for reads and short mutations | The callee stores or returns the data, or crosses a thread/task boundary → own it |
| `clone()` or restructure? | Restructure the borrow | The value is small/`Copy`, or cloning is measured and intentional |
| `dyn Trait` or generic? | Generic/`impl Trait` for one concrete call path | Heterogeneous collections, plugin boundaries or reduced code size → `dyn` |
| Enum or trait? | Enum when the set of variants is closed and known | Open extension by downstream crates → trait |
| `Box<dyn Error>` or typed enum? | Typed enum in libraries | Application `main`/boundary where context matters more than type → `anyhow` |
| `Rc`/`Arc` or restructure? | Restructure ownership first | Genuine shared ownership with a documented lifetime → `Rc`/`Arc`, `Weak` for back-edges |
| `RefCell` or `Mutex`? | `RefCell` single-threaded | Shared across threads → `Mutex`/`RwLock`; lock-free needs → atomics with a memory-order argument |
| `String` or `&str`/`Cow`? | Borrow when the caller owns the text | Storing, returning or mutating → `String`; mixed → `Cow<'a, str>` |

Record which option was chosen and what evidence would change it.

## Correctness, security and operations

- **Ownership is API design.** Prefer taking `&T` for reads, `&mut T` for mutation, and owned `T` when the value is consumed. Returning `&str` tied to a local is a design error, not a compiler quirk.
- **Lifetimes describe, they do not extend.** `'static` means the type can live forever, not that it leaks. Adding `'static` to make an error disappear usually breaks the caller.
- **Elision is a rule, not a guess.** Each input reference gets its own lifetime; with `&self`, the output takes `self`'s lifetime. If the output depends on another input, annotate explicitly.
- **Traits belong to the consumer.** Define a small trait where it is used; return concrete types from producers. Prefer `impl Trait` in argument position for simple bounds and explicit generics when the type is named.
- **Object safety is a constraint.** Generic methods, `Self` returns and associated constants block `dyn Trait`. Choose `dyn` for runtime polymorphism and `impl Trait`/generics for monomorphised static dispatch, and state the trade-off (code size, compile time, dynamic dispatch).
- **Enums make illegal states unrepresentable.** Match exhaustively; avoid `_ =>` that hides new variants; use `#[non_exhaustive]` for public enums that will grow.
- **Errors are part of the API.** `Result<T, E>` with a specific `E`; implement `std::error::Error` and `source`; `?` should preserve context. `unwrap`/`expect` are for invariants proven at that point, with a message.
- **Interior mutability is a borrowing strategy, not a free pass.** `Cell` for `Copy`, `RefCell` for single-threaded dynamic borrows (panics at runtime on violation), `Mutex`/`RwLock` for threads, atomics for simple shared state. Every one moves a compile-time check to runtime or to ordering discipline.
- **Smart pointers encode sharing and ownership.** `Box` for indirection, `Rc` for single-thread shared ownership, `Arc` for threads, `Weak` to break cycles, `Cow` for borrow-or-own, `Pin` for immovable data. Document cycles and the drop order.
- **Unsafe needs a proof.** Keep the block minimal, write `// SAFETY:` invariants, and test them. A safe wrapper must be sound for arbitrary safe callers.
- **Edition-dependent behaviour:** 2024 changes temporary scopes, `if let` scopes, RPIT capture, match ergonomics reservations, `unsafe extern` and the `gen` keyword. Test after migration; do not assume the compiler's `cargo fix` preserves intent.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Overlapping borrows | `E0502` / `E0499` | End the first borrow sooner; split fields; use a local copy |
| Value does not live long enough | `E0597` | Return owned data; accept the owner as a parameter; restructure |
| Cannot move out of a reference | `E0507` | `Option::take`, `mem::replace`, `clone`, or take by value |
| Missing trait bound | `E0277` | Add the precise bound; check whether the type actually implements it |
| Trait not object-safe | `E0038` | Remove generic method, add `where Self: Sized`, or use an enum instead of `dyn` |
| Non-exhaustive match | `E0004` | Handle the variant; avoid silent `_` for domain enums |
| Recursive type infinite size | `E0072` | `Box` the recursive field |
| `Rc` cycle leak | Memory grows; destructors not run | Use `Weak` for back-edges; document ownership |
| `RefCell` panic | `already borrowed` at runtime | Shorten the borrow; use `try_borrow`; reconsider the design |
| Error loses its cause | `source()` is `None`; logs lack context | Use `#[source]`/`#[from]`, or `anyhow::Context` at the boundary |
| Unsafe UB not caught by tests | No Miri; aliasing/provenance bug | Reduce unsafe, document invariants, run Miri on a supported target, add edge tests |

Never claim a compile-fail test, Miri run or benchmark passed without its output.

## Verification and completion criteria

```bash
cargo check --all-targets
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt --all -- --check
# unsafe evidence, when in scope
cargo +nightly miri test
```

Complete when:

- the compiler and edition are recorded;
- the diagnostic is quoted and the structural cause is explained;
- the fix preserves the API's invariants and does not widen to `'static` or `unsafe` without justification;
- public traits and enums have a considered object-safety and growth story;
- errors keep their source and context;
- a regression test covers the original failure;
- unsafe code has a documented invariant and a Miri or targeted result, or the gap is named;
- remaining risk is listed and unrun checks are labelled.

## Related first-party skills

- `rust` — family entry: routing and cross-cutting toolchain facts.
- `rust-async` — task lifetime, `Send`/`'static`, pinning and cancellation, which build on these types.
- `rust-tooling` — edition/compiler configuration, clippy lints, MSRV and Miri invocation.
- `rust-web` and `rust-web-*` (planned) — framework-specific trait and error conventions.
- `database`, `database-*` — data modelling and transactions behind the Rust types.
- `testing`, `testing-*` — test strategy and property/compile-fail testing.
- `software-engineering`, `software-engineering-code-review` — general design and review discipline.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Rust entry as of 2026-12-08. The Rust Book, Rust Reference, API guidelines and std documentation are the authorities. Nothing is bundled or silently applied.

## Sources

- Rust release notes: 1.100.1 (2026-11-27). Accessed 2026-12-08. https://doc.rust-lang.org/stable/releases.html
- The Rust Edition Guide: editions and Rust 2024 changes. Accessed 2026-12-08. https://doc.rust-lang.org/edition-guide/
- The Rust Programming Language, Appendix E: Editions. Accessed 2026-12-08. https://doc.rust-lang.org/stable/book/appendix-05-editions.html
- Announcing Rust 1.85.0 and Rust 2024 (2025-02-20). Accessed 2026-12-08. https://blog.rust-lang.org/2025/02/20/Rust-1.85.0
- Miri repository and README: UB detection, limitations, nightly install. Accessed 2026-12-08. https://github.com/rust-lang/miri

## Reference map

| File | Load when |
|---|---|
| [Ownership and lifetimes](references/ownership-and-lifetimes.md) | Diagnosing a borrow error, designing an API's lifetimes, or choosing between borrowing and owning |
| [Traits, errors and pointers](references/traits-errors-and-pointers.md) | Choosing `dyn` versus generics, shaping an error type, or selecting interior mutability and smart pointers |
| [Failure modes](references/failure-modes.md) | Matching an error code to a structural cause and deciding what evidence to require |
| [Sources](references/sources.md) | Checking which official page or version supports a claim |
