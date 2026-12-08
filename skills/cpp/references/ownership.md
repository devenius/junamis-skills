# Ownership overview

Load this to triage an ownership or lifetime symptom and decide whether it belongs to `cpp-memory`.

## The ownership question

For every resource (heap memory, file descriptor, lock, socket, GPU buffer) ask:

1. **Who owns it?** Exactly one owner, or a documented shared owner.
2. **When is it released?** Deterministically at scope exit (RAII), or by a counted last-owner rule.
3. **Can anyone observe it after release?** If yes, the design has a dangling-reference risk, not just a bug.
4. **Is ownership transferred or shared?** Move for transfer, `shared_ptr` only for genuine shared lifetime, never as a default.

## Defaults that age well

- **Values and RAII first.** A `std::string`, `std::vector`, `std::unique_ptr` or a small owning class releases at scope exit, including during exceptions.
- **`unique_ptr` for exclusive heap ownership.** Prefer `std::make_unique`. A custom deleter expresses an external resource.
- **`shared_ptr` only for shared lifetime.** It is not a fix for unclear ownership; it hides it and adds atomic reference-count cost. Use `weak_ptr` to break cycles.
- **`span`/`string_view`/references are non-owning.** They must never outlive their referent. A function returning `string_view` into a temporary is a bug on the first call.
- **Move transfers, copy duplicates.** After a move the source is valid but unspecified; do not read it except to assign or destroy it.
- **Rule of zero / five.** Prefer classes that own one resource with the rule of zero. If you define a destructor, copy or move operation, consider all five.

## Lifetime and dangling

| Symptom | Likely cause | Next step |
|---|---|---|
| Crash or garbage after a function returns | Reference or pointer to a local or temporary | Find the referent's lifetime; own the value or extend the lifetime explicitly |
| Use-after-free only under load | Object destroyed while another thread or callback still holds it | Make the owner explicit; use `weak_ptr` or a join before destruction |
| Iterator invalidation | Container mutated while iterating | Restructure the loop; reserve or index carefully |
| Double free | Two owners of one raw pointer | One owner plus non-owning observers, or a smart pointer |
| Leak | Owning raw pointer lost on an early return or exception | Wrap in RAII; check all exits |
| Dangling `this` in a stored callback | Callback outlives the object | Capture a weak handle, or tie the callback's lifetime to the object |

## Where this ends and `cpp-memory` begins

This file is a triage map. Detailed RAII patterns, allocator design, move-semantics pitfalls, undefined-behaviour categories and sanitizer triage live in `cpp-memory`. Load that capability when:

- a sanitizer (ASan, UBSan, MSan, TSan) reports an issue;
- ownership is unclear in an API or class hierarchy;
- a custom allocator, arena or pool is involved;
- a crash needs a minimal reproducer and a lifetime proof.

## Red flags in review

- Raw `new`/`delete`, or `malloc`/`free` in C++ code without a wrapper.
- A `shared_ptr` parameter passed by value when a reference or `const&` would do.
- `std::move` on a `const` object or on a return of a local (it inhibits copy elision).
- Returning references or views to members of temporaries.
- `release()` without a documented new owner.
- Destructors that can throw or that block.
