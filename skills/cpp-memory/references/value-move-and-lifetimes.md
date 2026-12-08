# Value, move and lifetimes

Load this when a reference dangles, a move does not do what was expected, or an API's lifetime contract is unclear.

## Value categories in practice

- An **lvalue** has an identity and persists; a **prvalue** is a temporary; an **xvalue** is an expiring object.
- `std::move(x)` is a cast to `T&&`; it does not move anything by itself. The move happens when a constructor or assignment binds the result.
- After a move the source is *valid but unspecified*. For standard types, calling `clear()` on a vector or `empty()` on a string is safe; reading its contents is not.

## Copy elision and guaranteed elision

Since C++17, `T x = T();` and returning a prvalue are guaranteed elision: no move or copy is called. Returning a named local is NRVO, which is optional; writing `return std::move(local);` turns NRVO into a move and is usually a pessimization.

```cpp
std::vector<int> make() {
  std::vector<int> v = ...;
  return v;            // NRVO if the compiler chooses
  // return std::move(v);  // do not: inhibits NRVO
}
```

## Five rules for move

1. Mark move operations `noexcept` when they cannot throw; otherwise containers may copy instead of move.
2. Do not move from `const` objects; `const T&&` binds to the copy constructor.
3. Leave the moved-from object in a valid state (usually empty or zeroed).
4. Do not use an object after moving from it except to assign or destroy it.
5. Move assignment must handle self-assignment (`if (this != &other)`).

## Dangling: the common patterns

| Pattern | Problem | Fix |
|---|---|---|
| `const std::string&` parameter stored as a member | Binds to a temporary at the call site | Store by value, or document the lifetime |
| `string_view` returned from a function building a temporary | View outlives the string | Return `std::string` |
| Reference member to a constructor argument | Argument may be a temporary | Take by value, or delete the constructor for temporaries |
| Iterator held across `push_back` | Reallocation invalidates it | Reserve, index, or restructure |
| Lambda capturing `this` stored beyond the object | Dangling `this` | Capture a `weak_ptr` or tie the callback's life to the object |
| `auto&&` bound to a function result then used later | Lifetime extension does not apply across a function | Own the result |
| `shared_ptr` raw alias after reset | Observer outlives owner | Use `weak_ptr` |

## Lifetime extension

Binding a temporary to a `const&` local or to a reference member of an aggregate extends its lifetime in specific cases. It does **not** extend through a function return, a range-for's initializer in older standards, or a reference member of a class. Do not rely on it implicitly; prefer values.

## Views

`std::string_view`, `std::span` and `std::mdspan` are cheap but non-owning.

- Take them as parameters, not as members or return values, unless the referent is guaranteed to outlive the object.
- `string_view` from a `std::string` is invalid after mutation or destruction.
- `span` from a temporary container dangles immediately.
- Constructing a `string_view` from a C string is fine only if the buffer outlives it.

## API design guidance

- Return by value; rely on elision.
- Accept `T` by value for sink parameters and move it, or accept `const T&` for read-only.
- Accept `std::span<const T>` / `std::string_view` for non-owning read-only ranges.
- Use `std::unique_ptr` for factory returns, not raw owning pointers.
- Make lifetime contracts visible in names and comments (`borrowed`, `owned`, `view`).

## Debugging a lifetime bug

1. Get the sanitizer report with symbols and the allocation/free stacks.
2. Identify the object and both stacks (allocated, freed, used).
3. Find the observer that outlived the owner.
4. Decide whether the observer should own, borrow more briefly, or use a weak handle.
5. Write a test that reproduces before the fix.
