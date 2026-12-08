# I/O and traces

Load when CPU is not the limit: requests block, disk or network waits dominate, or a distributed trace is the best evidence.

## 1. Signs that the problem is I/O or waiting

- CPU utilization is low while latency is high.
- Threads are blocked on sockets, disk, locks or a pool.
- The event loop is delayed although JavaScript CPU time is low.
- A trace shows a long span with no CPU work under it.
- Queue depth or pool waiters grow.

A CPU profile will look empty in all of these cases. Switch tools rather than staring at a flat flame graph.

## 2. Off-CPU and wall-clock analysis

An off-CPU profile records stacks when threads are *not* running, often annotated with the blocking reason or the duration.

- Use it to find lock waits, synchronous I/O, page faults and scheduler delays.
- It answers "where did the time go while nothing was on CPU".
- It does not prove the cause: pair it with the syscall, lock or span that explains the wait.
- On runtimes without off-CPU support, use wall-clock sampling (include idle states) or tracing.

## 3. Syscalls and the kernel

- `strace -c` or `perf trace` summarise syscall time and counts; useful for unexpected reads, writes, `fsync`, `connect` or polling.
- `perf stat` gives context switches, page faults, cache misses and CPU cycles.
- Disk: `iostat`, `iotop`, latency and queue depth. High utilization with rising await is saturation.
- Network: retransmits, drops, DNS time, TLS handshake, connection churn.
- Permissions matter: kernel tracing may require elevated capabilities; get approval and scope it.

Beware of tracing overhead and of flooding a log with per-call records. Summarise, filter, and bound the window.

## 4. Event-loop lag (async runtimes)

For Node.js, `perf_hooks.monitorEventLoopDelay()` and `performance.eventLoopUtilization()` expose delay and busy fraction. High lag with low CPU often means blocked I/O callbacks, a synchronous CPU task, or many microtasks; high utilization means the loop is saturated. The APIs are version-dependent; check the installed runtime's docs.

Other event-loop runtimes expose equivalent metrics. Measure lag *during* the workload, not at idle.

## 5. Traces

A trace is a tree of spans across services. Read it for:

- **Critical path:** the chain that determines the response time, not every parallel branch.
- **Gaps:** time between spans where nothing is recorded: queueing, scheduling, pool wait, GC, or uninstrumented work.
- **Self time of a span:** duration minus children, to find the layer that actually spends the time.
- **Fan-out:** many small calls that add up, or one slow dependency.
- **Retries:** repeated spans after timeouts, which amplify load during a slowdown.

Traces show where time is spent across boundaries; they rarely explain why inside a process. Pair a suspicious span with a profile of that service.

Sampling and instrumentation choices matter: head sampling may miss the slow tail, and missing spans create false gaps. Check the sampling rate and what is instrumented before concluding.

## 6. Blocking, queues and pools

- Pool wait time is often the hidden latency: measure checked-out count, waiters and wait duration, not only query time.
- Queue depth and age of the oldest item distinguish "slow consumer" from "arrival burst".
- Lock contention shows as blocked threads; reduce the critical section or the sharing.
- A synchronous call in an async handler blocks everything behind it; find it with event-loop lag plus stacks.

## 7. Disk and network capacity

- IOPS versus throughput versus latency: a device can be at 100% utilization with low throughput if requests are small.
- Random versus sequential access changes the limit by orders of magnitude.
- Network: bandwidth, packet rate, connection count and TLS cost are separate limits.
- Shared or noisy environments need per-tenant limits; a global average can hide one tenant.

## 8. Checklist

- The symptom is reproduced and CPU is confirmed not to be the limit.
- The wait is attributed to a syscall, lock, pool, queue or span.
- The trace sampling and instrumentation gaps are understood.
- The measurement window covers the slow period.
- Overhead and permissions are recorded.
- A hypothesis is validated by a targeted change or counter, not only by a gap in a chart.
