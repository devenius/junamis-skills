# Ruby memory and garbage collection

## When to load this reference

Load this when RSS or heap grows, GC pauses hurt latency, allocations dominate, or a GC/JIT configuration change is proposed.

## How MRI GC works

- Mark-and-sweep with compaction, generational collection (minor/major) and incremental marking. Most objects die young; survivors are promoted.
- The heap is organised into pages and size pools. Fragmentation and large objects can keep RSS high even after the live set shrinks.
- Major GC marks all live objects; minor GC marks the young generation plus remembered old objects. Write barriers keep the remembered set correct.
- Since Ruby 3.4, alternative GC implementations can be loaded at runtime with `RUBY_GC_LIBRARY` when the build uses `--with-modular-gc` (the MMTk library is experimental).

## Observe before tuning

```bash
ruby -e 'pp GC.stat'
ruby -e 'pp GC.stat.slice(:count, :minor_gc_count, :major_gc_count, :heap_live_slots, :heap_free_slots, :total_allocated_objects, :time)'
ruby -e 'pp GC.latest_gc_info'
ruby -e 'pp ObjectSpace.count_objects'
ruby -e 'p GC.config'
```

Useful fields include `count`, `minor_gc_count`, `major_gc_count`, `heap_live_slots`, `heap_allocated_pages`, `total_allocated_objects`, `malloc_increase_bytes` and `time`. Field sets differ by version; read what your build prints.

`GC::Profiler` measures individual collections:

```ruby
GC::Profiler.enable
# ... work ...
puts GC::Profiler.result
GC::Profiler.disable
```

## Find what is retained

- `ObjectSpace.memsize_of(obj)` for large objects.
- `ObjectSpace.trace_object_allocations` plus `allocation_sourcefile`/`allocation_sourceline` to attribute retained objects.
- `ObjectSpace.dump_all(output: file)` (requires `objspace`) produces a heap dump for offline analysis.
- `memory_profiler` reports retained vs allocated memory per line or gem.
- `derailed_benchmarks` measures boot and request memory in Rails apps.
- `GC.stat_heap` shows per-size-pool pressure.

Typical causes of growth:

- unbounded caches or hashes keyed by request data;
- class-level arrays or memoised singletons that accumulate;
- retained closures, thread-locals or fibers;
- large strings kept alive by a small slice (duplicate or slice explicitly);
- gems that intern symbols from arbitrary input;
- fragmentation after a burst, visible in RSS but not live slots.

## Reducing allocation

- Reuse buffers; prefer `each` and streaming over building intermediate arrays.
- Avoid string concatenation in loops; use `<<` on a mutable buffer or `String.new`.
- Use frozen literal strings and symbols for constants.
- Prefer `Struct`/`Data` or small objects over hashes for hot paths when it measurably helps.
- Avoid exceptions for expected flow; raising builds a backtrace.
- Measure with `memory_profiler` or allocation counts before and after.

## Tuning (last resort)

GC parameters come from `GC.config` (3.4+) and `RUBY_GC_*` environment variables such as `RUBY_GC_HEAP_INIT_SLOTS`, `RUBY_GC_HEAP_GROWTH_FACTOR`, `RUBY_GC_MALLOC_LIMIT` and `RUBY_GC_OLDMALLOC_LIMIT`. Names and defaults vary by version.

Rules:

- Change one variable; measure the same workload; record the value and build.
- Do not copy tuning from another application.
- Prefer fixing retention and allocation over enlarging the heap.
- Compaction (`GC.compact`) can reduce fragmentation but moves objects and costs time; do it at a controlled point (for example before fork), not per request.

## Fork and copy-on-write

Preloading then forking shares pages until they are written. GC marking and object mutation cause writes, reducing sharing. Techniques such as compacting before fork or disabling GC in short-lived children are tradeoffs to measure, not defaults.

## Verification

- Compare RSS, live slots, major/minor GC counts and GC time before and after.
- Run long enough to distinguish a leak from a plateau.
- State the Ruby version, YJIT state, workload and machine.
- Report `unmeasured` rather than guessing.

## Anti-patterns

- Calling `GC.start` in a hot path.
- Disabling GC to "improve" performance without a bounded process.
- Treating high RSS as a leak without a live-set check.
- Tuning env vars without a baseline.
- Assuming JRuby/TruffleRuby use MRI's GC knobs.
