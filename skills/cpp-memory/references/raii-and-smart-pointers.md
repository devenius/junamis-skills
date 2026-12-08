# RAII and smart pointers

Load this when designing an owning type or deciding how a resource should be represented.

## RAII in one rule

Acquire in a constructor (or factory), release in the destructor, and never expose the raw resource without a reason. The destructor runs on scope exit and during stack unwinding, so the resource is released on every exit path, including exceptions.

```cpp
class File {
public:
  explicit File(const char* path) : handle_(std::fopen(path, "rb")) {
    if (!handle_) throw std::runtime_error("open failed");
  }
  ~File() { if (handle_) std::fclose(handle_); }
  File(const File&) = delete;
  File& operator=(const File&) = delete;
  File(File&& other) noexcept : handle_(std::exchange(other.handle_, nullptr)) {}
  File& operator=(File&& other) noexcept {
    if (this != &other) { if (handle_) std::fclose(handle_); handle_ = std::exchange(other.handle_, nullptr); }
    return *this;
  }
private:
  std::FILE* handle_;
};
```

The rule of zero is better: hold a member that already manages the resource (`std::FILE*` wrapped, or a standard type) and write no special members.

## Rule of zero / three / five

- **Zero:** no user-declared destructor, copy or move. Members manage themselves.
- **Three (pre-C++11 style):** destructor, copy constructor, copy assignment.
- **Five:** the three plus move constructor and move assignment.

If you declare any one of the five, consider all of them. A declared destructor suppresses implicit moves. Prefer `= default` and `= delete` to hand-written bodies.

## Smart pointer matrix

| Need | Type | Cost | Notes |
|---|---|---|---|
| Exclusive ownership | `unique_ptr<T>` | Raw pointer | Move-only; `make_unique`; custom deleter for C APIs |
| Exclusive ownership of array | `unique_ptr<T[]>` | Raw pointer | Prefer `std::vector` for dynamic size |
| Shared ownership | `shared_ptr<T>` | Two words plus control block; atomic count on copy | Copy increments; passing by value increments |
| Observe shared | `weak_ptr<T>` | Control block | `lock()` to get a temporary `shared_ptr`; breaks cycles |
| Non-owning observer | `T*`, `T&`, `span<T>`, `string_view` | None | Document lifetime |

## `make_shared` and `make_unique`

- `std::make_shared<T>(args...)` performs one allocation for object and control block; it cannot accept a custom deleter.
- `std::make_unique<T>(args...)` is the default for exclusive ownership.
- `shared_ptr<T>(new T)` is two allocations and is not exception-safe if another argument throws. Prefer the factory.

## `enable_shared_from_this`

Use it when a member must hand out a `shared_ptr` to itself. It works only after the object is owned by a `shared_ptr`; calling `shared_from_this()` on a stack object throws `bad_weak_ptr`. In a constructor it is too early.

## Custom deleters

```cpp
struct Fclose { void operator()(std::FILE* f) const noexcept { if (f) std::fclose(f); } };
using FilePtr = std::unique_ptr<std::FILE, Fclose>;
```

The deleter is part of the type; a `unique_ptr` with a stateless deleter is the size of a pointer. `shared_ptr` stores the deleter in the control block, so its type is erased.

## `shared_ptr` costs and traps

- Reference counting is atomic; copying one in a hot loop is measurable.
- Prefer `const shared_ptr<T>&` or `T*`/`T&` for parameters that do not participate in ownership.
- Cycles leak. Use `weak_ptr` for back edges, caches and observers.
- Aliasing constructor `shared_ptr<T>(owner, ptr)` shares a control block while pointing at a subobject; use it for members of shared objects, not as a general cast.

## Review checklist

- Every owning raw pointer is wrapped or documented.
- Every `new`/`malloc` has exactly one matching release path.
- Destructors are `noexcept` and do not block.
- Moved-from objects are reassigned before use.
- `shared_ptr` is justified by real shared lifetime.
- `weak_ptr::lock()` result is checked.
- No `release()` without a new owner.
