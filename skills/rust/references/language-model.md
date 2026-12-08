# Rust language model and routing

## The three axes

A Rust problem usually sits on one of three axes. Name the axis before choosing a fix.

| Axis | Question it answers | Owner |
|---|---|---|
| Language | What may this code express, and what does the compiler prove? | `rust-language` |
| Async/runtime | When does this work run, who owns it, and how does it stop? | `rust-async` |
| Tooling | Which compiler, edition, features and targets produce the artifact? | `rust-tooling` |

Most real defects cross two axes. A `future is not Send` error is an async error caused by a language-level value held across `.await`. A feature-unification bug is a tooling error that changes language behaviour. Route to the axis that owns the fix, and name the other axis in the report.

## What Rust guarantees, and what it does not

Rust's safe subset prevents data races and a large class of memory errors at compile time. It does not prevent:

- deadlocks, livelocks or starvation;
- logical races that are memory-safe;
- leaks (memory can be leaked safely with `Box::leak`, `Rc` cycles, or `mem::forget`);
- resource leaks (files, sockets, tasks) without `Drop` discipline;
- panics, or unwinding across FFI boundaries;
- integer overflow in release builds unless `overflow-checks` is enabled;
- denial of service from unbounded allocation or unbounded queues.

Say "memory-safe" only for the property the compiler actually checks. Do not claim a program is correct or secure because it compiles.

## Ownership in one paragraph

Each value has one owner; moving transfers ownership; `Copy` types duplicate instead. Borrowing gives `&T` (shared) or `&mut T` (exclusive), and the borrow checker enforces aliasing XOR mutation. Lifetimes describe how long a borrow must stay valid; they do not extend any value's life. When the compiler rejects a program, the usual choices are, in order: shorten the borrow, move ownership, return an owned value, split the struct, or use a documented interior-mutability type. `clone()` and `unsafe` are valid but must be justified.

## Selection examples

- "Why can't I hold this `MutexGuard` across `.await`?" → `rust-async` (the guard is not `Send`); load `rust-language` only if the lock choice itself is in question.
- "Should this be `Box<dyn Error>` or an enum?" → `rust-language`.
- "The release build enables a feature the debug build does not." → `rust-tooling`.
- "Our MSRV job fails after adding a dependency." → `rust-tooling`, with `rust-language` if the new API is the cause.
- "A spawned task keeps running after the request is cancelled." → `rust-async`.
- "Miri reports undefined behaviour in a hand-written `Vec`." → `rust-language` for the unsafe invariant, `rust-tooling` for the Miri invocation, `rust-async` only if the UB involves threads.

## Review order for mixed work

1. Read `Cargo.toml`, `rust-toolchain.toml` and the lockfile. Version facts come first.
2. Reproduce with `cargo check` and note the exact diagnostic code.
3. Decide whether the fix changes types/ownership (language), task lifetime (async) or build configuration (tooling).
4. Make one change at a time and re-run the same command.
5. Verify with the narrowest test that would fail before the change.

## Boundaries

This family shapes Rust code and its build. It does not own HTTP framework behaviour (`rust-web*`), database design (`database*`), test strategy (`testing*`), deployment (`devops*`) or incident response (`reliability*`). When a task is mostly one of those, do the Rust seam and hand off the rest.
