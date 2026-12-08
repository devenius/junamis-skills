---
name: cpp-memory
description: "Use when C or C++ code has an ownership, lifetime or undefined-behaviour problem: leaks, double frees, dangling references, smart-pointer or move-semantics mistakes, allocator pressure, or a sanitizer report (ASan, UBSan, MSan, TSan). Establishes the standard, compiler and sanitizer configuration, then applies RAII and value semantics, proves lifetimes, and adds a regression test."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cpp
  category: languages
  kind: capability
---

# C++ memory, ownership and undefined behaviour

## Purpose and activation

Make object lifetime explicit and mechanical: every resource has one owner, release happens at scope exit, and no reference outlives its referent. Undefined behaviour is treated as a defect to be proven and removed, not as a compiler quirk to be worked around.

Activate when:

- a sanitizer reports a heap-use-after-free, leak, double free, misaligned access, signed overflow, or data race;
- ownership is unclear in a class, API or callback;
- a smart pointer, `std::move`, reference or view is involved in a bug;
- an allocator, arena, pool or custom `operator new` is in play;
- code crashes only in release, or behaves differently across compilers;
- a review must decide whether a raw pointer is owning or observing.

## When not to use

- **Profiling, cache layout, algorithm choice, benchmark design or contention tuning:** use `cpp-performance`; fix the lifetime bug first if both are present.
- **Build flags, sanitizer wiring, CMake/Bazel/Meson or ABI configuration:** use `cpp-tooling`.
- **General concurrency reasoning, lock ordering or deadlock strategy:** use `software-engineering-concurrency`; this skill covers the C++ memory model and tools.
- **A broad C++ architecture or routing decision:** use `cpp`.
- **Test strategy or coverage policy:** use `testing` or `testing-unit`.
- **A live incident:** stabilise and roll back with `reliability-*` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Standard | `-std=`/`/std:` and the target's `cxx_std_*`; the minimum supported standard, not just the developer's. |
| Compiler and library | `g++ --version`, `clang++ --version`, `cl --version`, the standard library, and the target triple. |
| Sanitizer setup | Existing ASan/UBSan/MSan/TSan targets or CI jobs, flags, suppression files, and whether dependencies are instrumented. |
| Ownership conventions | Smart-pointer usage, `gsl::owner`, raw-pointer policies, `extern "C"` seams, custom deleters. |
| Allocators | Custom `operator new`, arenas, pools, `pmr`, jemalloc/tcmalloc/mimalloc, and their lifetimes. |
| Exceptions/RTTI | `-fno-exceptions`, `-fno-rtti`, `noexcept` conventions, destructors that may throw. |
| Threads | Threading library, atomics usage, `memory_order` choices, thread ownership of objects. |
| Baseline | A clean build and test run, plus the current sanitizer output on the failing test. |
| Acceptance | The observable proof: sanitizer-clean test, no leak growth, a lifetime assertion that fails on the old code. |

At authoring time (2026-12-08) the latest published standard is C++23 (ISO/IEC 14882:2024); C++26 is not yet published. Sanitizer behaviour and available checks depend on compiler, version and target, so record them rather than assuming.

## Workflow

1. **Reproduce with a tool.** Get a minimal reproducer and a sanitizer or valgrind report with symbols. Record the compiler, flags and standard.
2. **Classify the defect.** Use the categories below: lifetime, ownership, arithmetic, aliasing, initialization, concurrency or allocator.
3. **Draw the lifetime.** For the failing object, write down creation, every observer, and destruction. Identify the first observer that outlives the owner.
4. **Choose the smallest structural fix.** Prefer a value or RAII wrapper over a manual check; prefer one clear owner over reference counting.
5. **Fix the cause, not the symptom.** Removing a `delete` or adding a `shared_ptr` to silence ASan is not a fix unless it matches the real lifetime.
6. **Add a regression test.** It must fail before the fix and pass after, under the sanitizer that found it.
7. **Re-run the matrix.** Debug and release, the sanitizers that apply, and the target that exposed the bug.
8. **Report.** State the defect class, the lifetime proof, the fix, the sanitizer evidence, and anything not covered.

### Smart-pointer selection

| Situation | Choice | Why |
|---|---|---|
| Exclusive heap ownership | `std::unique_ptr<T>` | Zero-overhead, move-only, expresses one owner. |
| Genuine shared lifetime | `std::shared_ptr<T>` | Counted ownership; use only when many owners really exist. |
| Observing a shared object without owning | `std::weak_ptr<T>` | Breaks cycles and detects expiry. |
| Non-owning parameter | `T&`, `const T&`, `T*`, `std::span<T>`, `std::string_view` | No ownership transfer. |
| Non-owning optional view | `T*` or `std::optional<std::reference_wrapper<T>>` | Explicit nullability. |
| External resource | `unique_ptr<T, Deleter>` | Custom close/release. |
| Polymorphic value | `unique_ptr<Base>` plus virtual destructor, or type erasure | Avoid slicing. |

Never use `shared_ptr` to avoid deciding who owns something.

### Undefined-behaviour categories

| Category | Examples | Tool |
|---|---|---|
| Use-after-free / dangling | Freed pointer dereference, reference to temporary, invalidated iterator | ASan, valgrind |
| Out-of-bounds | Array index, `vector::operator[]`, buffer overflow, `memcpy` size | ASan, `_GLIBCXX_ASSERTIONS` |
| Integer overflow | Signed overflow, bad shift, division by zero, narrowing | UBSan |
| Uninitialized read | Uninitialized local or member, padding comparisons | MSan, compiler warnings |
| Strict aliasing / type punning | Accessing through the wrong type, bad `reinterpret_cast` | UBSan, careful review |
| Misaligned access | Reinterpreting a byte buffer as `T*` | UBSan |
| Lifetime/object model | Access before construction or after destruction, overlapping copies | Review, ASan |
| Data race | Unsynchronised access to non-atomic shared data | TSan |
| Null/dangling `this` | Calling a member on a destroyed object | ASan, review |

## Correctness, security and operations

- **RAII is the default.** A destructor releases the resource; scope exit and stack unwinding do the rest. Classes that own a resource should follow the rule of zero, or consciously the rule of five.
- **Value semantics reduce bugs.** Return by value and rely on copy elision; pass views for read-only parameters. A reference member can dangle; a value member cannot outlive its owner.
- **Move leaves a valid but unspecified source.** Do not read a moved-from object except to assign or destroy it. Do not `std::move` a `const` object, and do not `std::move` a local in a `return` statement (it inhibits NRVO).
- **References and views are borrowed.** Document the lifetime contract; never return a view into a temporary or a local.
- **Exception safety has levels.** Basic (no leak, valid state), strong (rollback), nothrow. Destructors should be `noexcept` and must not throw.
- **Overflow is a security issue.** Signed overflow is UB and can become an exploitable bounds error. Use checked arithmetic or unsigned where wrapping is intended, and state which.
- **Aliasing breaks optimizations.** `reinterpret_cast` between unrelated types, and unions read from the wrong member, are UB except for narrow standard allowances (`std::bit_cast`, `memcpy`, `std::launder` where required).
- **Allocators are owned too.** An arena must outlive every object allocated from it; `pmr` resources must outlive their containers. A pool that frees objects of the wrong size corrupts the heap.
- **Concurrency needs a memory-order argument.** Default to `seq_cst`; use acquire/release only with a documented happens-before proof. TSan finds races but not all ordering bugs.
- **Leaks are not always heap.** File descriptors, sockets, handles and GPU buffers need RAII wrappers as much as memory.

Version-dependent advice: `std::make_unique` (C++14), `std::byte` (C++17), `std::pmr` (C++17), `std::span`, `std::bit_cast` and `std::start_lifetime_as` (C++20/23), `std::expected` (C++23), `std::mdspan` (C++23), and hardening flags (`-D_GLIBCXX_ASSERTIONS`, `-D_LIBCPP_HARDENING_MODE=...`) all depend on the standard library and version. Confirm both.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Silencing ASan by deleting the free | Leak or later corruption | Find the real owner; fix the lifetime |
| `shared_ptr` cycle | Memory grows, destructors never run | Break with `weak_ptr` or redesign ownership |
| Dangling view | Crash or garbage after the owner dies | Own the data or tighten the lifetime; add a test |
| Moved-from object reused | Empty string/vector surprises, crash | Reassign before use; document the contract |
| Exception escapes a destructor | `std::terminate` | Mark `noexcept`, catch internally, log and continue |
| Iterator invalidation | Crash under container mutation | Reserve, restructure, or use indices |
| Signed overflow "works" | UB exploited by the optimizer | Use unsigned or checked arithmetic; add UBSan |
| Strict-aliasing miscompile | Different result at `-O2` | Use `memcpy`/`bit_cast`; avoid type punning |
| Thread race that vanishes under ASan | TSan needed separately | Run TSan; document the ordering |
| Arena outlives its objects | Crash at shutdown or reuse | Tie the arena's lifetime to its users |
| Leak hidden by a global | RSS grows slowly | Track with LeakSanitizer and ownership review |

When a sanitizer cannot run on the target or dependency, say so explicitly. A passing run on an uninstrumented dependency does not prove the dependency clean.

## Verification and completion criteria

```bash
# record the toolchain
g++ --version
clang++ --version
# address and undefined behaviour
cmake -S . -B build-asan -DCMAKE_BUILD_TYPE=Debug \
  -DCMAKE_CXX_FLAGS="-fsanitize=address,undefined -fno-omit-frame-pointer -g"
cmake --build build-asan --parallel
ctest --test-dir build-asan --output-on-failure
# threads, in a separate build
cmake -S . -B build-tsan -DCMAKE_BUILD_TYPE=Debug \
  -DCMAKE_CXX_FLAGS="-fsanitize=thread -g"
cmake --build build-tsan --parallel && ctest --test-dir build-tsan --output-on-failure
```

Complete when:

- the standard, compiler, standard library and sanitizer configuration are recorded;
- the defect class is named and the lifetime of the failing object is written down;
- the fix has a regression test that fails on the old code and passes on the new;
- the applicable sanitizers are clean, or the gap and its reason are named;
- debug and release behaviour are both checked when the bug was optimization-sensitive;
- no leak remains in the exercised paths, or remaining growth is explained;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

- `cpp` - family entry for a broad or mixed C++ request; load it when the concern is not yet isolated.
- `cpp-performance` - after correctness, for measuring the cost of the fix or tuning a hot path.
- `cpp-tooling` - sanitizer wiring, compiler flags, ABI settings and build targets.
- `software-engineering-concurrency` - lock ordering, deadlock strategy and shared-state design beyond C++ specifics.
- `testing-unit`, `testing-integration` - harness and test-topology decisions for the regression test.
- `security`, `security-secrets` - when the bug is a memory-safety exploit primitive or involves sensitive data.
- `software-engineering-debugging` - general reproduction and diagnosis discipline.

Siblings are advisory, not dependencies; load only what the task needs.

## External recommendations

None. `catalog/external-skills.yaml` has no verified C or C++ entry as of 2026-12-08. The C++ standard, cppreference, sanitizer documentation and the compiler manual are the authorities. No external skill is required, bundled or silently applied.

## Sources

- ISO/IEC 14882:2024 (C++23), latest published standard; ISO/IEC DIS 14882 (C++26) under development. Accessed 2026-12-08. https://www.iso.org/standard/83626.html and https://www.iso.org/standard/91179.html
- cppreference: RAII, smart pointers, object lifetime, undefined behaviour. Accessed 2026-12-08. https://en.cppreference.com/
- Clang AddressSanitizer, UndefinedBehaviorSanitizer, MemorySanitizer and ThreadSanitizer documentation. Accessed 2026-12-08. https://clang.llvm.org/docs/
- GCC releases: 16.2 (2026-08-07), 15.3 (2026-06-12). Accessed 2026-12-08. https://www.gnu.org/software/gcc/releases.html
- LLVM releases: 23.1.7 (2026-12-01). Accessed 2026-12-08. https://www.llvm.org/

## Reference map

| File | Load when |
|---|---|
| [RAII and smart pointers](references/raii-and-smart-pointers.md) | Designing an owning class or choosing between `unique_ptr`, `shared_ptr`, `weak_ptr` and raw observers |
| [Value, move and lifetimes](references/value-move-and-lifetimes.md) | Diagnosing dangling references, move-semantics bugs, copy elision or a lifetime-sensitive API |
| [Allocators](references/allocators.md) | A custom allocator, arena, pool or `pmr` resource is involved, or allocation pressure is suspected |
| [Undefined behaviour](references/undefined-behavior.md) | A sanitizer fired, or release/debug behaviour differs and UB must be ruled in or out |
| [Sources](references/sources.md) | Checking which page or version supports a claim, or recording discovery evidence |
