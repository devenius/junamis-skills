# Concurrency and ABI

Load this when scaling is limited by threads, synchronization, inlining or binary interface costs.

## Concurrency performance

### Diagnose first

- **Scaling curve:** throughput versus thread count. Flat or falling curves indicate a serial section or contention.
- **Lock profile:** `perf lock`, VTune, or a mutex wrapper with timing.
- **TSan:** correctness, not speed; a race is a bug even if fast.
- **CPU utilization:** if threads are not busy, they are waiting (lock, I/O, condition variable).

### Common causes

| Cause | Evidence | Remedy |
|---|---|---|
| Lock contention | High wait time on one mutex | Shorter critical section, sharding, lock-free where justified |
| False sharing | Scaling worse with padding removed | Align/pad per-thread data |
| Cache-line ping-pong | `perf c2c` | Thread-local accumulation, then merge |
| Oversubscription | Context switches dominate | Match threads to cores; avoid blocking in pools |
| Contention on allocator | Scaling flattens in allocation-heavy code | Per-thread arena or `pmr` |
| Spurious wakeups | Busy loop in wait | Condition variable with predicate |
| Serialization by a shared counter | Atomic increment hotspot | Batched or per-thread counters |

### Memory model

- `std::memory_order_seq_cst` is the default and easiest to reason about.
- `acquire`/`release` establish happens-before; `relaxed` provides atomicity only.
- A data race on a non-atomic is undefined behaviour, not "just" a wrong value.
- `std::atomic<T>::is_lock_free()` matters; large atomics may take a lock.
- `volatile` is not synchronization.

### Parallelism patterns

- Data parallelism: `std::thread` plus a work split, or OpenMP, or a task library (TBB, `std::execution` when available).
- Producer/consumer: bounded queues with backpressure.
- Avoid parallelizing a memory-bandwidth-bound loop beyond saturation.
- Measure the serial fraction (Amdahl) and the actual speed-up, not the theoretical one.

## ABI and optimization

### Inlining

- A function defined in a header can inline; one defined in another TU cannot without LTO.
- `-Winline`/`-Rpass=inline` (Clang) reports the decisions.
- Over-inlining bloats the instruction cache; measure.
- `inline` is a linkage hint, not a command.

### LTO

- Link-time optimization exposes cross-TU inlining and devirtualization.
- Costs build time and memory; can change behaviour with UB or ODR violations.
- Compare binary size and runtime before adopting.

### PGO

- Profile-guided optimization uses a training run to weight branches and inlining.
- Training data must match production; otherwise it pessimizes.
- Two-stage: instrument, run representative workload, rebuild with the profile.

### Devirtualization

- `final`, whole-program knowledge, or LTO can remove virtual calls.
- Sealed hierarchies and `std::variant` + `visit` can be faster than virtual dispatch, but measure.

### ABI costs

- Crossing a shared-library boundary prevents inlining and may force a different calling convention.
- `std::function` type-erases and may allocate; templates and function pointers have different costs.
- Passing large objects by value copies; by `const&` does not, but for small trivially copyable types by value can be better.
- Exception tables and RTTI add size; `-fno-exceptions`/`-fno-rtti` change what is possible.
- Struct layout affects cache and ABI; reordering is an ABI break.

### CPU targeting

- `-march=native` optimizes for the build machine; distributed binaries must use a portable baseline with runtime dispatch (`target_clones`, `ifunc`, explicit ISA checks).
- Record the ISA features used and the minimum CPU.

## Measurement checklist

- Same flags, same machine, same input for both variants.
- Separate correctness (sanitizers) from timing (release-like).
- Report scaling, latency percentiles and memory as applicable.
- State what was not measured.
