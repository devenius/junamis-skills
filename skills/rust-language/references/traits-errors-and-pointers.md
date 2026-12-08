# Traits, errors, interior mutability and pointers

## Traits and generics

### Static versus dynamic dispatch

- `fn f<T: Trait>(x: T)` / `impl Trait` in argument position: monomorphised, one copy per concrete type, inlined, larger binary.
- `fn f(x: &dyn Trait)` / `Box<dyn Trait>`: one copy, vtable indirection, heterogeneous collections.

`impl Trait` in return position hides the concrete type but still captures lifetimes. In edition 2024, RPIT captures all in-scope lifetime parameters by default; use `use<..>` to opt out when the capture is unintended.

### Object safety

A trait is usable as `dyn Trait` only if it has no generic methods, no methods returning `Self` by value, no associated constants, and no `where Self: Sized` requirements on the methods you call through the vtable. `where Self: Sized` removes a method from the vtable, which is often the right compromise.

### Generic bounds

```rust
fn process<T>(items: &[T]) -> Vec<String>
where
    T: Display + Send + 'static,
{ /* ... */ }
```

Add a bound only when the body requires it. Too broad a bound makes the function unusable; too narrow a bound makes it fail to compile. Prefer the standard traits (`AsRef`, `Into`, `From`, `Iterator`) over inventing a new one when the meaning is the same.

### Coherence and orphan rules

An impl is allowed only if the trait or the type is local. Use a newtype to implement a foreign trait for a foreign type. Blanket impls (`impl<T: Bound> Trait for T`) can conflict and should be rare.

## Enums and pattern matching

```rust
enum State { Idle, Running { since: Instant }, Failed { error: Error } }
```

- Model mutually exclusive state; do not use `(bool, Option<T>)`.
- Match exhaustively; avoid `_ =>` for domain enums so a new variant is a compile error.
- Use `#[non_exhaustive]` on public enums and structs that may grow; downstream matches must then include `_`.
- `if let`, `let else` and `let` chains (where the installed compiler and edition support them) reduce nesting. Check the compiler version.
- Bindings default to move; use `ref`/`&` or `match &value` to borrow.

## Error handling

| Context | Recommended shape |
|---|---|
| Library | Specific enum implementing `std::error::Error`, with `#[source]` or `#[from]`; `thiserror` removes boilerplate |
| Application boundary (`main`, handler, CLI) | Context-rich dynamic error (`anyhow::Error`, `eyre`) with `.context(...)` |
| No-std / embedded | Small custom enum, no allocation, no `std::error::Error` unless available |
| Unknown foreign error | Keep the original as `source`, do not stringify it away |

Rules:

- `?` converts with `From`; implement it deliberately.
- `unwrap`/`expect` only for a proven invariant; `expect` with a message is better than `unwrap`.
- Do not return `Box<dyn Error>` from a public library API if callers need to match on the error.
- Do not log and return the same error twice; log at one boundary.
- Redact secrets from error chains before display.

## Interior mutability

| Type | Threads | Mechanism | Failure mode |
|---|---|---|---|
| `Cell<T>` | No | Copy in/out | None (no borrows) |
| `RefCell<T>` | No | Runtime borrow flag | Panic on conflicting borrow |
| `Mutex<T>` | Yes | Lock | Deadlock, poisoning (std) |
| `RwLock<T>` | Yes | Reader/writer lock | Writer starvation, deadlock |
| Atomics | Yes | Ordering | Wrong `Ordering` → subtle races |
| `OnceCell`/`OnceLock` | Yes | One-time init | Init race handled |

Use `try_borrow`/`try_lock` when failure is recoverable. Document lock ordering.

## Smart pointers

- `Box<T>`: single owner, heap, needed for recursive types and trait objects.
- `Rc<T>` / `Arc<T>`: shared ownership; `Rc` is not `Send`, `Arc` is `Send + Sync` only if `T` is.
- `Weak<T>`: non-owning back-edge; `upgrade()` returns `Option`.
- `Cow<'a, T>`: borrow or own; useful for conditional allocation.
- `Pin<Box<T>>`: immovable allocation; required for self-referential futures.
- `Mutex<Arc<...>>` vs `Arc<Mutex<...>>`: choose which is shared and which is locked.

Document cycles, drop order and the cost of atomic reference counting.
