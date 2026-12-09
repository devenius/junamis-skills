# Allocators

Load this when a custom allocator, arena, pool, `pmr` resource or allocation-pressure question is involved.

## Vocabulary

- **Allocator**: a type satisfying the Allocator requirements, used by containers via `allocator_traits`.
- **Arena / monotonic buffer**: a large block from which smaller allocations are carved; freed all at once.
- **Pool**: fixed-size blocks recycled; fast for many same-size objects.
- **`std::pmr`**: polymorphic memory resources (C++17) - a runtime-selected `memory_resource` behind `polymorphic_allocator`.
- **`operator new`/`delete`**: global or class-level replacement; affects every allocation unless scoped.

## Decision table

| Situation | Option | Trade-off |
|---|---|---|
| Many short-lived objects with one lifetime | Arena / `monotonic_buffer_resource` | Fast allocation, no per-object free; the arena must outlive all objects |
| Many same-size objects churned | Pool / free-list | Fast, fragmentation-resistant; wrong-size frees corrupt |
| Reduce allocation in a hot container | `reserve`, small-buffer type, `pmr` with a stack buffer | Memory vs speed |
| General-purpose allocator is the bottleneck | jemalloc, tcmalloc, mimalloc via linking | Whole-process effect; measure before adopting |
| Library must not impose an allocator | `pmr` at the API boundary | Slight indirection |
| Instrument allocations | Replace `operator new`/`delete` or use the sanitizer | Must be consistent across the program |

## `pmr` lifetime rules

```cpp
std::pmr::monotonic_buffer_resource arena(/*initial buffer*/);
std::pmr::vector<int> v(&arena);   // arena must outlive v
```

- A container holds a pointer to its resource. The resource must outlive every container and object allocated from it.
- `monotonic_buffer_resource` releases only at destruction; individual deallocations are no-ops. Do not use it for long-lived churn.
- Copying a `pmr` container copies the resource pointer unless the allocator is propagated; check `propagate_on_container_copy_assignment`.
- Passing a `pmr` container across an API boundary requires the caller to share the resource's lifetime.

## Custom `operator new`

- Global replacement affects the whole program, including libraries and the standard library. It must handle zero-size requests, alignment, and the nothrow forms.
- Class-level `operator new`/`delete` must be a matched pair, including sized and aligned overloads (C++17).
- Mismatched `new[]`/`delete` or sized/unsized delete is undefined behaviour.
- `std::align_val_t` overloads are required for over-aligned types.

## Alignment

- Over-aligned types (e.g. SIMD) need aligned allocation. C++17 provides aligned `new`; `std::aligned_alloc`, `posix_memalign` and `_aligned_malloc` (Windows) are the C routes.
- A pool must respect the maximum alignment of its objects.
- Casting a byte buffer to `T*` without `std::align` and a constructed object is UB (lifetime and alignment).

## Failure and fragmentation

- Allocation failure throws `std::bad_alloc` unless the nothrow form is used. Embedded and game code often disable exceptions and use a custom failure policy; document it.
- Fragmentation is a lifetime problem, not only a size problem: long-lived mixed with short-lived allocations. Separate arenas by lifetime.
- A leak in an arena is invisible to LeakSanitizer when the arena itself is freed at exit. Track high-water marks.

## Measurement

- Count allocations: replace `operator new`, use a sanitizer's allocation stats, or a profiler (heaptrack, massif, VTune, Instruments).
- Measure bytes and count, peak and total, before and after.
- Do not claim an allocator is faster without a benchmark on the real workload. See `cpp-performance`.

## Review checklist

- Does every allocated object die before its arena?
- Is the allocator propagated or shared where containers cross boundaries?
- Are `new`/`delete` forms matched, including arrays, sizes and alignment?
- Is a global `operator new` replacement intentional and thread-safe?
- Is fragmentation measured, not guessed?
