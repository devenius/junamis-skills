# Memory and allocation

Load when memory grows, GC dominates, allocation churn is suspected, or a heap snapshot needs interpretation.

## 1. Decide the question

- **Leak:** retained memory grows without bound over repeated identical work.
- **High-water mark:** memory peaks then returns; maybe acceptable, maybe too high.
- **Churn:** allocation rate is high and GC dominates even if the heap is flat.
- **Fragmentation / capacity:** the process holds more than live objects require.
- **Cache growth:** retained by design but unbounded or poorly evicted.

Each question needs a different capture. "Memory is high" is not yet a question.

## 2. Metrics first

Before a snapshot, record over time:

- heap used, heap total, external/native memory;
- GC count, pause time and reclaim efficiency;
- RSS versus heap (native allocations and fragmentation live outside the JS heap);
- request rate and payload size, so memory per unit of work is comparable;
- container limit and OOM events.

A snapshot without a time series cannot tell a leak from a warm cache.

## 3. Heap snapshots

A heap snapshot is a graph of objects and references at one instant.

- **Shallow size:** memory of the object itself.
- **Retained size:** memory that would be freed if the object were collected (including everything it exclusively retains).
- Sort by retained size to find the real holders.
- Compare snapshots: take one after warmup, one after `N` operations, one after `2N`. Objects that grow with `N` are candidates.
- Use the "objects allocated between snapshot A and B" comparison rather than diffing raw totals.
- Follow the retainer path from a growing object to a root. That path is the leak hypothesis.

Snapshot caveats: taking one pauses or slows the process, the file can be large, and the act of capture can change lifetimes. Do it on a staging replica or with a bounded production window and approval.

## 4. Allocation profiling

Two common modes (Chrome DevTools names them this way; other runtimes differ):

- **Sampling:** low overhead, statistical, good for long-running production windows; gives approximate byte counts by stack.
- **Instrumentation on timeline:** records every allocation in a window; higher overhead, exact for the window, good for isolating a leak or a burst.

Read allocation profiles by stack: which call path allocates the most bytes and objects. Then check whether those objects survive (retained) or die young (churn). Churn is a GC problem; survival is a leak or cache problem.

## 5. GC pressure

Signs: high allocation rate, frequent minor collections, long major pauses, rising heap after each cycle.

Levers (apply only after evidence):

- reduce per-request allocations, especially in hot loops;
- reuse buffers or objects where ownership is clear;
- bound caches and queues;
- tune heap/GC settings only with before/after pause data;
- move large, long-lived data out of the hot heap where the runtime allows.

Do not "fix" GC by making the heap enormous without checking pause time and container limits.

## 6. Native and external memory

Heap snapshots do not show everything. Check:

- off-heap buffers, thread stacks, mmapped files;
- connection pools and caches outside the managed heap;
- native library leaks (use the platform's allocator tools);
- shared memory and child processes.

If RSS grows while the managed heap is flat, look outside the managed heap.

## 7. Common mistakes

| Mistake | Why it misleads | Correction |
|---|---|---|
| Reading total heap as leak | Caches and garbage inflate it | Compare after forced GC across equal workloads |
| Sorting by shallow size | The real holder is a small object with big retained graph | Sort by retained size |
| One snapshot | No growth evidence | Take a series across `N`, `2N` operations |
| Ignoring the retainer path | Blame the wrong object | Follow retainers to a root |
| Ignoring GC | Churn looks like a leak | Measure allocation rate and pauses |
| Ignoring native memory | RSS disagrees with heap | Check external/native allocations |
| Production snapshot unapproved | Pause and data exposure | Use a replica or get a bounded approval |

## 8. Reporting

```
Question: leak | high-water | churn | cache
Workload: ... operations, N = ...
Metric: heap/RSS at N and 2N, GC pauses ...
Capture: tool and version, snapshot files, allocation window ...
Finding: retained set grows with N via <retainer path> / allocation hot stack ...
Confidence: ... (snapshot count, workload match, symbols)
Not shown: native memory ..., other tenants ...
Next experiment: ... (confirm with a targeted change)
```
