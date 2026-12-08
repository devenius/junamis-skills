# Ownership, borrowing and lifetimes

## The rules

1. Every value has one owner.
2. When the owner goes out of scope, the value is dropped (unless moved).
3. You may have either one `&mut T` or any number of `&T`, never both at once.
4. References may not outlive the value they point to.

`Copy` types (integers, `bool`, `char`, shared references, tuples of `Copy`) are duplicated on assignment; other types move. `Clone` is explicit and may allocate.

## Reading a borrow error

```text
error[E0502]: cannot borrow `v` as mutable because it is also borrowed as immutable
```

The note names the live shared borrow and the line where it starts. Ask: what keeps that borrow alive? Usually a reference stored in a variable, a slice, or an iterator that is still in scope. The fix is to end the first borrow earlier, not to fight the compiler.

Common structural fixes, in order of preference:

1. **Shorten the borrow**: scope the reference, collect the needed values, drop the iterator.
2. **Split the struct**: borrow disjoint fields separately; the borrow checker understands field-level splits.
3. **Take ownership**: accept `T` instead of `&T`, or return owned data.
4. **Use a local copy**: `let x = self.field;` for `Copy` data.
5. **Interior mutability**: `Cell`, `RefCell`, `Mutex` when the aliasing is genuinely dynamic.
6. **`clone()`**: when the value is small or the cost is measured.
7. **`unsafe`**: only with a written invariant and a test.

## Lifetime elision

- Each elided input reference gets its own lifetime parameter.
- If exactly one input lifetime is elided, it is assigned to all elided outputs.
- If one input is `&self` or `&mut self`, its lifetime is assigned to all elided outputs.

If the output should depend on two inputs, write the bound explicitly. If you find yourself adding `'static`, check whether you actually mean "owned".

## Lifetime bounds

```rust
struct Parser<'a> { input: &'a str }
impl<'a> Parser<'a> {
    fn next(&mut self) -> Option<&'a str> { /* returns a slice of input */ }
}
```

- `'a: 'b` means `'a` outlives `'b`.
- `T: 'a` means every reference inside `T` outlives `'a`.
- Associated types may need `where Self: 'a` on a trait method that returns a borrow of `self`.

Variance matters: `&'a T` is covariant in `'a`, `&'a mut T` is invariant in `T`, and `Cell<T>` is invariant. Invariance often explains why a shorter lifetime does not coerce.

## Ownership in APIs

| Signature | Meaning |
|---|---|
| `fn f(&T)` | Read-only, caller keeps ownership |
| `fn f(&mut T)` | Temporary exclusive mutation |
| `fn f(T)` | Consumed; caller gives it up |
| `fn f(&self) -> &T` | Output tied to `self` |
| `fn f(&self) -> T` | Owned output, no tie |
| `fn f<'a>(&'a self) -> Cow<'a, T>` | Borrow when possible, own when not |

Prefer the least restrictive signature that the implementation can support. A function that only reads should not take `&mut` or ownership.

## Self-referential data

A struct cannot normally hold a reference to its own field. Options: `Pin` with careful unsafe, an index/handle instead of a reference, or an owning wrapper (`self_cell`, `ouroboros`). Async state machines do this internally; user code usually should not.

## Common traps

- Holding a `MutexGuard` while awaiting another lock → deadlock.
- Returning an iterator that borrows a local collection.
- Storing `&str` in a struct that outlives the source.
- `impl Trait` in return position capturing more lifetimes than intended (edition 2024 changed the default capture).
- Closures capturing the whole struct when they need one field (disjoint captures since edition 2021).
