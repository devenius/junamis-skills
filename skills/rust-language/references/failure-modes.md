# Language failure modes

## Borrow checker

| Code | Message | Structural cause | Recovery |
|---|---|---|---|
| E0502 | cannot borrow as mutable because also borrowed as immutable | Live shared borrow | End the borrow; split fields; copy the value |
| E0499 | cannot borrow as mutable more than once | Two live `&mut` | Sequence the mutations; use indices; restructure |
| E0505 | cannot move out because borrowed | Move while a borrow is live | Drop the borrow first; clone if appropriate |
| E0507 | cannot move out of borrowed content | Moving through `&` | `take`, `replace`, `clone`, or take by value |
| E0515 | cannot return reference to local | Returned borrow of a local | Return owned data or accept the owner |
| E0597 | borrowed value does not live long enough | Lifetime too short | Restructure ownership; add a precise bound |
| E0716 | temporary value dropped while borrowed | Temporary bound to a reference | Bind the temporary to a `let` |
| E0106 | missing lifetime specifier | Ambiguous elision | Annotate the relation |
| E0310 | `T` may not live long enough | Missing `T: 'a` | Add the bound or own the data |

Do not "fix" these with `'static`, `unsafe`, or an unconditional `clone()` before naming the live borrow.

## Traits and types

| Code | Message | Recovery |
|---|---|---|
| E0277 | trait bound not satisfied | Add the correct bound; check the type's impls; check feature gates |
| E0038 | trait cannot be made into an object | Remove generic methods; add `where Self: Sized`; use an enum |
| E0119 | conflicting implementations | Remove a blanket impl; use a newtype |
| E0117 | only traits defined in the current crate can be implemented | Newtype wrapper |
| E0207 | type parameter not constrained | Use the parameter in the impl or remove it |
| E0072 | recursive type has infinite size | `Box` the recursive field |
| E0004 | non-exhaustive patterns | Handle the variant; reconsider `_` |
| E0308 | mismatched types | Read the expected/found note; coercion sites differ from generic sites |
| E0599 | no method found | Missing trait import, wrong receiver, or feature not enabled |

## Runtime and logic

| Symptom | Cause | Recovery |
|---|---|---|
| `RefCell` panic | Overlapping dynamic borrow | Shorten borrow; `try_borrow`; redesign |
| Memory growth with `Rc` | Reference cycle | `Weak` back-edges; break on drop |
| Deadlock | Lock ordering, or lock held across await | Consistent order; never hold across await |
| Unexpected drop order | Struct fields drop in declaration order; locals reverse order | Make ownership explicit; use a guard |
| Lost error cause | `map_err` to string | Preserve `source`; add context |
| Integer overflow differs | Debug checks, release wraps | Decide policy; `overflow-checks`; checked arithmetic |
| Edition migration changes behaviour | Temporary scope, captures, match ergonomics | Read the edition guide; add a test; adopt intentionally |

## Unsafe

- Invariant violations often pass tests. Require a `// SAFETY:` comment, a minimal block, and Miri where supported.
- Miri detects many UB classes (out-of-bounds, use-after-free, uninitialised reads, data races, some aliasing violations) but not all; it cannot prove soundness.
- FFI is largely outside Miri. Review ABI, ownership, nullability, panic boundaries and thread-safety by hand.

## Reporting

Distinguish "does not compile", "compiles but test fails", "test not run" and "verified under Miri". Quote the diagnostic and the command. If a needed compiler, target or tool is unavailable, report the blocker rather than guessing the result.
