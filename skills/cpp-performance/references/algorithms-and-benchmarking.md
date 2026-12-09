# Algorithms and benchmarking

Load this when choosing an algorithm or container, or when a benchmark must be designed or judged.

## Complexity is the first-order effect

- Know the input size distribution. O(n log n) beats O(n^2) only above the crossover; for tiny n a linear scan of a vector beats a hash map.
- Measure the constant factors at realistic sizes. A "better" complexity with huge constants can lose.
- Amortized versus worst-case: `vector::push_back` is amortized O(1) but reallocates; a latency-sensitive path may need `reserve`.
- Watch hidden O(n): copying a `std::string` in a loop, `map::operator[]` on a hot path, repeated `find` in a list.

## Container selection

| Need | Default | Alternative |
|---|---|---|
| Contiguous sequence | `std::vector` | `std::array` for fixed size, `std::deque` for stable ends |
| Fast lookup by key | `std::unordered_map` | `std::map` for ordered iteration; sorted `vector` for small n or read-heavy |
| Stable addresses | `std::list`/`std::map` | `std::deque` chunks; intrusive lists |
| Heap | `std::priority_queue` | Sorted vector for small n |
| Bitset | `std::vector<bool>` (proxy) | `std::bitset` fixed, or a byte vector when proxies hurt |
| String building | `std::string` with `reserve` | `std::ostringstream` (slower), `fmt`-style library |

Hash maps depend heavily on the implementation and hash quality. Measure insert, lookup and iteration separately.

## Algorithmic patterns

- **Sort once, then binary search** instead of repeated linear scans.
- **Batch** to improve locality and amortize overhead.
- **Avoid repeated work:** hoist invariants, memoize pure computations, cache with an explicit invalidation policy.
- **Choose the right pass:** single pass versus multiple; fused loops can help locality but hurt readability.
- **Use the standard algorithms** (`std::ranges` in C++20) - they are well-tested and often well-optimized.

## Benchmarking discipline

```cpp
// Google Benchmark sketch
static void BM_Parse(benchmark::State& state) {
  auto input = make_input(state.range(0));
  for (auto _ : state) {
    auto result = parse(input);
    benchmark::DoNotOptimize(result);
  }
  state.SetComplexityN(state.range(0));
}
BENCHMARK(BM_Parse)->Range(1 << 10, 1 << 20)->Complexity();
```

Rules:

1. **Representative input.** Real data, real sizes, real distributions.
2. **Warm-up and steady state**, or explicitly cold-start.
3. **Multiple repetitions**; report median and spread, not the best run.
4. **DoNotOptimize / clobber** so the optimizer cannot delete the work.
5. **Pin the CPU** and control frequency (`cpupower frequency-set`, `taskset`).
6. **Same flags** for both variants; change one thing.
7. **Measure the real application** when the microbenchmark suggests a win.
8. **Statistical honesty:** overlapping confidence intervals mean no demonstrated difference.
9. **Report environment:** CPU, RAM, OS, compiler, flags, library versions.
10. **Beware special cases:** data that fits in cache, perfectly predicted branches, constant-folded inputs.

## Comparing variants

- Run A and B interleaved to cancel drift.
- Report effect size, not only p-values.
- Prefer confidence intervals and the full distribution.
- A 2% win inside 5% noise is not a win.

## Amdahl and scaling

- Speed-up is bounded by the fraction you improve.
- Measure scaling with core count to find the serial fraction and contention.
- Little's law for queues: concurrency = throughput x latency.

## Common traps

| Trap | Symptom | Fix |
|---|---|---|
| Optimizer removed the loop | Nanoseconds for heavy work | Sink the result |
| Dead code from constant input | Unrealistically fast | Randomize or read input at runtime |
| Cache-warm microbenchmark | Big win that vanishes in the app | Realistic working set |
| Wrong baseline | Comparing against `-O0` | Same flags |
| Single run | Noise reported as gain | Repetition and statistics |
| Over-fitting to one machine | Regression elsewhere | Test on target hardware |
