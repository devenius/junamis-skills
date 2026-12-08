# Optimization levers

Load when the bottleneck is known and you are choosing the kind of change to make.

## 1. Remove work

The best optimization is not doing the work.

- Avoid computing values that are never used.
- Short-circuit on cheap conditions first.
- Deduplicate repeated calls in one request (memoize per-request, not globally).
- Replace N+1 remote calls with one batched call.
- Precompute at write time when reads dominate and the value is stable.

Removing work is usually safer than making the same work faster, and it composes with every other lever.

## 2. Algorithmic change

Change the growth rate, not the constant.

- Choose the right data structure: hash lookup instead of linear scan, heap instead of repeated sort, set membership instead of nested loops.
- Reduce complexity class where input can grow: `O(n²)` to `O(n log n)` or `O(n)`.
- Exploit structure: sort once and merge, index instead of scan, prune instead of enumerate.
- Watch the hidden constants and memory: a better complexity with a huge constant can lose at small `n`.

Verify at several input sizes, including the largest realistic one, and state the range you measured. An algorithmic win that is not visible at production size is not yet a win.

## 3. Constant-factor work

Same algorithm, less overhead.

- **Allocation:** reuse buffers, avoid per-item objects, pool where measured, prefer streaming over materialising.
- **Copies:** move instead of copy, avoid needless serialization/deserialization, pass views rather than slices.
- **I/O:** batch writes, buffer reads, reduce syscalls and round trips, reuse connections.
- **Serialization:** choose a cheaper format only after measuring both encode and decode.
- **Locking:** shrink critical sections, use finer-grained or lock-free structures only with evidence.
- **Compilation/runtime:** check build flags and runtime options; a debug build is not a baseline.

Constant-factor work is bounded by Amdahl's law but is often low-risk and local. Measure it at the same workload; do not extrapolate a microbenchmark to the product path.

## 4. Caching

A cache is a correctness and operations decision as much as a performance one.

Define before implementing:

- **Key:** includes every input that affects the result, including tenant, locale, permissions and version.
- **Invalidation:** on write, TTL, version tag, or event. What staleness is acceptable, for how long?
- **Consistency:** is a stale result allowed? For authorization or money, usually not.
- **Bound:** max entries, max bytes, eviction policy.
- **Stampede:** single-flight or lock on miss, jittered TTL.
- **Cold start:** behaviour when empty; does it thundering-herd the backend?
- **Observability:** hit rate, miss rate, evictions, memory.

Measure hit rate on a real trace. A cache with a low hit rate adds latency and memory. Test the invalidation path explicitly; most cache bugs are stale-data bugs.

## 5. Batching

Batching amortises fixed cost across items.

- Bound by count **and** time; an unbounded batch adds unbounded latency at low load.
- Decide the failure semantics: retry the whole batch, per-item retry, or drop with a marker.
- Preserve ordering if the consumer depends on it.
- Measure p99, not only throughput; batching often improves the mean and worsens the tail.
- Keep backpressure: a batch queue that grows without limit converts a latency problem into an outage.

## 6. Concurrency and parallelism

- Parallelise independent work only; shared locks and a single database can erase the gain.
- Bound the pool from Little's law (`L = λ × W`), not from a round number.
- Distinguish CPU-bound (worker threads/processes) from I/O-bound (async or more threads).
- Watch contention, context switches and memory per unit of concurrency.
- More concurrency raises throughput until a resource saturates, then lowers it by queueing.

## 7. Tradeoff summary

| Lever | Best for | Main risk |
|---|---|---|
| Remove work | Any hot path | Behaviour change if the work had a side effect |
| Algorithmic | Growing inputs, hot loops | Memory blow-up, worse constant at small n |
| Constant-factor | Bounded hot code | Effort with a capped payoff |
| Cache | Repeated expensive reads | Stale data, memory, stampede |
| Batch | Per-item overhead dominates | Tail latency, partial failure |
| Concurrency | Independent work with idle resources | Contention, saturation, complexity |

Choose the lever whose mechanism matches the measured bottleneck, and record which one you chose and why.
