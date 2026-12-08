# Concurrency failure modes and recovery

Use this reference when something hangs, corrupts, leaks or collapses under load, and you need a safe diagnostic sequence.

## First: preserve evidence, then restore service

An intermittent concurrency bug is expensive to reproduce. Before killing a process or restarting a service:

1. Capture full stacks of every thread or task.
2. Capture queue depths, pool sizes, connection counts and memory high-water marks.
3. Save logs with timestamps and request IDs, plus any core dump if policy allows.
4. Note the load, version, configuration and recent changes.
5. Then mitigate, and record what mitigation was applied.

Never paste a core dump, heap dump or full environment into a shared log if it may contain secrets or personal data.

## Symptom to cause

| Symptom | Likely causes | Evidence to gather |
|---|---|---|
| Process hangs, CPU idle | Deadlock, lost wakeup, blocked send with no receiver, pool exhausted | Stacks with a wait cycle; queue state; lock owners |
| Process spins at 100% CPU | Livelock, busy-wait, spinlock contention | Stack samples; retry counters; lock profile |
| Intermittent wrong value | Data race, atomicity violation, stale read | Race detector; invariant log; minimal repro |
| Duplicate side effect | Retry of non-idempotent work, double delivery, missing dedup | Request/effect IDs; retry log; storage state |
| Memory climbs and never falls | Unbounded queue, leaked tasks, retained buffers, listener leak | Heap profile; queue depth; task count |
| Latency grows with load | Contention, unbounded buffering, thread starvation, GC pressure | Wait time, lock profile, queue time, CPU profile |
| Shutdown never completes | Swallowed cancellation, non-daemon thread, blocked I/O | Stack of the shutdown path; cancellation counts |
| Occasional crash in a collection | Concurrent map/collection mutation | Race report; the exact access pair |

## Recovery playbook

**Hang or deadlock**

1. Reproduce in a test if possible; otherwise attach read-only.
2. Dump all stacks (`SIGQUIT` for Go, `jstack` for Java, `py-spy dump` for Python, `gdb -p`/`dlv attach` for native or Go).
3. Find a cycle: thread A waits for lock 1 held by B, B waits for lock 2 held by A.
4. Mitigate by restarting with a deadline or disabling the feature; do not silently kill and move on.
5. Fix the order or remove hold-and-wait; add a timeout only as a guard, not as the fix.
6. Add a regression test that forces the interleaving.

**Suspected data race**

1. Run the existing test under a race detector; add the missing path to the test.
2. If the detector is clean, add an invariant assertion and a seeded stress run.
3. Shrink to the smallest reproducer; do not "fix" by adding a sleep.
4. Fix by removing sharing, then confinement, then a correct guard; re-run the detector and stress.

**Overload or queue growth**

1. Confirm the producer rate exceeds the consumer rate, or the consumer is blocked.
2. Check downstream latency and errors before blaming the queue.
3. Bound the queue and choose a shedding policy; add load shedding upstream.
4. Protect the system with a deadline and a circuit breaker; scale only if the downstream can take it.
5. Watch memory and latency after the change.

**Leak**

1. Take two heap snapshots and diff retained objects.
2. Count tasks, threads, goroutines, timers, listeners and file descriptors over time.
3. Find the owner that never completes or the collection that never releases.
4. Add a supervised scope or a bounded pool; add a leak check to the test.

## Anti-patterns

- Adding `sleep` to make a race disappear.
- Retrying a flaky test until green.
- Holding a lock while calling a network or database.
- Using an unbounded queue "temporarily".
- Catching cancellation and returning success.
- Catching a broad exception inside a worker and losing the error.
- Shutting down a pool without draining or cancelling.
- Assuming a race detector proves correctness.
- Blaming the runtime before checking the invariant and the access pattern.

## Reporting blocked work

If you cannot reproduce, cannot run the detector, or lack access to the failing environment, report:

- what was observed and where (logs, stacks, versions);
- which hypotheses were tested and ruled out;
- what evidence is missing and why;
- the narrowest action that would unblock (a dump, a seed, a load profile, a staging replica);
- what mitigation is in place meanwhile.

Do not describe a mitigation as a fix, and do not close a concurrency bug on the strength of one passing run.
