# Cache and data layout

Load this when a hot loop is memory-bound or a layout change is being considered.

## The hierarchy in practice

| Level | Typical latency | Order of magnitude |
|---|---|---|
| Register | ~1 cycle | - |
| L1 cache | ~4 cycles | tens of KB |
| L2 | ~12-20 cycles | hundreds of KB to a few MB |
| L3 | ~40-70 cycles | tens of MB, shared |
| Main memory | ~100-300 cycles | GB |
| SSD | ~100 microseconds | - |
| Network | milliseconds | - |

Exact numbers are machine-specific; measure on the target. The ratio matters more than any single figure.

## Principles

- **Sequential access wins.** Hardware prefetchers handle strides well; pointer chasing does not.
- **Working set size decides the level.** Shrinking a struct so a hot array fits L2 can beat any instruction-level optimization.
- **Density beats cleverness.** Contiguous arrays of the fields you actually scan reduce both cache lines and TLB pressure.
- **Every indirection is a potential miss.** `vector<unique_ptr<T>>` is a cache miss per element; `vector<T>` is not (when `T` is movable and stable addresses are not required).

## AoS versus SoA

```cpp
// Array of structs: one cache line carries all fields
struct Particle { float x, y, z, vx, vy, vz, mass; };
std::vector<Particle> aos;

// Structure of arrays: a loop touching only x is dense
struct Particles { std::vector<float> x, y, z, vx, vy, vz, mass; };
```

- AoS is better when a loop touches most fields of one object.
- SoA is better when a loop touches few fields of many objects, or vectorization is desired.
- Measure; the answer depends on the access pattern and the compiler's vectorization.

## False sharing

Two threads writing different variables in the same cache line serialize on the cache-coherence protocol.

```cpp
struct alignas(64) Counter { std::atomic<long> value; };  // one counter per line
```

- Pad or align hot per-thread data to the destructive interference size.
- `std::hardware_destructive_interference_size` (C++17) is a hint, not a guarantee; some standard libraries warn about using it for layout.
- Confirm with `perf c2c` or by comparing scaling with and without padding.

## Prefetching and branches

- Hardware prefetchers handle sequential and strided patterns; software prefetch (`__builtin_prefetch`) can help pointer chasing but is easy to overdo.
- Branch misprediction is expensive; sorted data or branchless code can help when the branch is truly unpredictable. Measure before rewriting.
- `[[likely]]`/`[[unlikely]]` (C++20) are hints; confirm codegen.

## Alignment and padding

- Reorder members largest-to-smallest to reduce padding (the compiler may not reorder for you).
- Packing (`#pragma pack`) saves memory but causes unaligned access penalties or faults; avoid unless the wire format demands it.
- Over-aligned types need aligned allocation (C++17 aligned `new`).

## Memory bandwidth

- When arithmetic intensity is low, the kernel is bandwidth-bound; improving instruction count does nothing.
- Roofline reasoning: estimate bytes moved and FLOPs; compare with the machine's bandwidth and peak.
- Multiple threads can saturate bandwidth and stop scaling; measure with increasing thread counts.

## NUMA

- On multi-socket machines, first-touch decides which node owns a page.
- Pin threads and initialize memory on the thread that will use it, or use `numactl` deliberately.
- Cross-node access is measurably slower; check `numastat`.

## TLB

- Huge pages reduce TLB misses for large working sets (`madvise(MADV_HUGEPAGE)`, `-z` options on some systems).
- Measure with `perf stat -e dTLB-load-misses` when the working set exceeds the TLB reach.

## Method

1. Establish the working set and the access pattern.
2. Use counters to decide whether the loop is compute- or memory-bound.
3. Change one dimension (layout, alignment, padding) at a time.
4. Re-measure with the same workload.
