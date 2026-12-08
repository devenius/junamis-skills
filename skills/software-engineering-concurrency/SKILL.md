---
name: software-engineering-concurrency
description: "Design, review and repair concurrent code: shared mutable state, data races, locks versus lock-free structures, deadlock and livelock, cancellation and its propagation, backpressure and bounded queues, and idempotency under retries. Use when threads, async tasks, actors, goroutines, worker pools or parallel processes are involved, or when a defect is intermittent, load-dependent or hangs."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: capability
---

# Software engineering: concurrency

## Purpose and activation

Make concurrent code correct under interleaving, cancellation and load, or explain precisely why it is not. The output is a concurrency model, a bounded change, and evidence from a repeatable test or stress run.

Activate when:

- Two or more execution units (threads, tasks, goroutines, actors, worker processes) can touch the same state, resource or ordering.
- A defect is intermittent, disappears under a debugger, depends on load, or manifests as a hang, partial write, duplicate effect or corrupted value.
- Work needs cancellation, timeouts, graceful shutdown, bounded queues or backpressure.
- A lock, atomic, channel, semaphore, executor or queue is being added, resized or removed.
- A review must judge whether shared state, retries or parallel workers are safe.

## When not to use

- Single-threaded code with no shared state and no asynchronous interleaving belongs to ordinary implementation or `software-engineering-implementation`.
- A failure whose cause is unknown but not concurrency-shaped belongs to `software-engineering-debugging`.
- Distributed-system correctness under partition, clock skew or partial failure needs the system-level reasoning in `software-architecture-system-design` plus a fault-injection harness; this skill supplies the local primitives and the testing method.
- Raw throughput and latency tuning belong to `performance`; come back here when the fix changes synchronization.
- Process isolation, containers and resource limits belong to `linux` or `devops` skills.
- Lockfile or dependency concerns are `software-engineering-dependency-management`.

## Project discovery

Establish these before changing synchronization, and record what you found:

1. **Execution model**: OS threads, green threads, event loop, actor runtime, or a mix. Is preemption real or cooperative?
2. **Runtime and version**: language and runtime version; the memory model and the primitives available differ by version (for example `asyncio.TaskGroup` arrives in Python 3.11, and Java structured concurrency is still preview in Java 21).
3. **Existing primitives**: which locks, atomics, channels, executors, pools and frameworks the project already uses. Follow the local idiom rather than mixing three styles.
4. **Invariants**: what must always hold for the shared state, and which fields or records form one logical unit.
5. **Ownership**: who creates, mutates, reads and destroys each shared object; is lifetime shorter than the task that uses it?
6. **Failure policy**: whether work is at-most-once, at-least-once or exactly-once in practice, and what a retry can duplicate.
7. **Capacity**: expected concurrency, queue depth, payload size, deadlines and the resource that runs out first (memory, connections, file descriptors, threads).
8. **Checks**: the project's test command, race detector, stress tests, and how to run one test repeatedly.

Read the manifest and CI configuration; do not infer the model from a single file extension.

## Workflow

1. **Restate the requirement.** What must be true under concurrency: mutual exclusion, ordering, exactly one effect, bounded memory, prompt cancellation, or progress? One sentence each.
2. **Draw the model.** List execution units, the shared state each touches, the resources, and the ordering edges. Name the invariant that can break.
3. **Classify the defect** before choosing a fix:
   - *Data race*: unsynchronized access, at least one write.
   - *Atomicity violation*: a check-then-act or read-modify-write that is not one unit.
   - *Ordering violation*: an assumption that one event precedes another without a happens-before edge.
   - *Deadlock*: a cycle of waits.
   - *Livelock or starvation*: work retries forever or one party never gets a turn.
   - *Leak or unbounded growth*: tasks, queues, buffers or connections that outlive their use.
4. **Prefer the simplest correct design.** In order: remove sharing (own the data), make it immutable, confine it to one execution unit, pass messages with a bounded channel, and only then add a lock. Lock-free design needs a measured reason and a proof sketch.
5. **If a lock is right**, hold it briefly, never do I/O or call unknown code under it, define a global lock order, and prefer a timeout or `try` variant where a hang is worse than an error. Document what the lock protects.
6. **If lock-free is right**, use the platform's atomic and concurrent collections rather than hand-rolled algorithms; state the memory ordering you rely on; handle ABA and retries; test under a race detector and a model checker where available.
7. **Make cancellation explicit.** Every long operation accepts a token (context, `Future`, `AbortSignal`, `CancellationToken`), checks it at blocking boundaries, and releases resources in `finally`/`defer`. Cancellation is cooperative: it requests, it does not guarantee immediate stop.
8. **Bound every queue and pool.** Choose the overflow policy deliberately: block, reject, shed the oldest, or drop with a metric. An unbounded queue is a latent out-of-memory error; a queue with no consumer is a leak.
9. **Make effects idempotent where retries are possible.** Use an idempotency key, a deduplication store, or a conditional write; assume at-least-once delivery unless the system proves otherwise.
10. **Test deterministically first, then stress.** Add a test with controlled ordering or injected delays for the exact interleaving, then a seeded stress run that repeats many times under a race detector and checks invariants after each iteration.
11. **Verify and report.** State the model, the change, the invariant checked, the number of iterations, and anything not tested (a different OS scheduler, a production kernel, a rare capacity).

### Decision points

- **Fix versus contain**: for an active incident, contain (shed load, disable the feature, serialize the path) and record it; then fix the cause.
- **Lock versus channel**: a lock protects state; a channel transfers ownership. If the data has one owner at a time, prefer the channel.
- **Buffer versus shed**: a buffer absorbs bursts but adds latency and memory; shedding protects the system. Choose from the service objective, not from convenience.
- **Retry versus fail**: retry only idempotent or protected work, with bounded attempts, backoff and jitter.

## Correctness, security and operations

- **Correctness**: the invariant, not just the happy path. Check every exit path for lock release and every error path for task cleanup. Verify progress under sustained load, not only under a single request.
- **Security**: shared state is a trust boundary. Validate before publishing to a queue, do not let one tenant's data leak through a reused buffer or a pooled object, and clear sensitive memory where the platform makes it meaningful. A debugger or heap dump can expose secrets; treat them as sensitive.
- **Resource limits**: threads and tasks are memory. Prefer bounded pools; size them from measured concurrency and the downstream limit, not from a round number.
- **Observability**: export queue depth, active workers, wait time, rejection count and cancellation count. A concurrency bug that is invisible is not fixed.
- **Shutdown**: define drain (stop accepting, finish in-flight, then cancel), a deadline, and what happens to work not finished.
- **Version-dependent advice**: memory-model guarantees, `TaskGroup` semantics, virtual threads and structured-concurrency APIs differ by version. Confirm the discovered version before relying on one.

## Failure modes and recovery

| Failure | Consequence | Recovery |
|---|---|---|
| Adding a lock without a defined scope | Two locks, unclear ownership, later deadlock | Document the protected invariant; shrink the critical section |
| Holding a lock across I/O or a callback | Contention, deadlock, stalled event loop | Move I/O outside the lock; re-check state after acquiring |
| Inconsistent lock order | Deadlock under rare interleaving | Impose and document a global order; use timeouts to fail fast |
| Unbounded queue or pool | Memory exhaustion, growing latency | Bound it; choose a rejection or shedding policy; alert on depth |
| Fire-and-forget task | Leak, lost error, work after shutdown | Keep a handle; await or supervise; use structured concurrency |
| Swallowing cancellation | Shutdown never completes | Re-raise after cleanup; do not treat cancel as success |
| Retrying non-idempotent work | Duplicate writes, double charges | Idempotency key or conditional write; else do not retry |
| Assuming a write is visible | Stale reads, torn values | Establish happens-before with a lock, channel or atomic |
| Testing only on a fast machine | Race hidden by timing | Inject delays, repeat, use a race detector, vary scheduling |
| "Fixing" a flaky test by retrying | Bug remains, signal lost | Reproduce, isolate, treat as a defect or record its rate |
| Reading a shared map without the lock | Crash or corruption | Use the same guard for every access, or a concurrent type |

If a hang cannot be reproduced, capture all stacks (`SIGQUIT`, thread dump, `py-spy`, `jstack`, `dlv`, `pprof`) before killing the process. Preserve evidence. If the environment lacks a race detector or the required runtime, report `blocked` with the exact gap rather than claiming the code is race-free.

## Verification and completion criteria

Use the project's own commands and a task-specific stress run; record exact commands and results.

- **Race detectors**: `go test -race ./...`, `go run -race`, ThreadSanitizer (C/C++/Rust), Java stress tools such as `jcstress` where configured. A detector finds only executed races; absence of a report is not proof.
- **Repeat with intent**: run the failing test many times with a fixed seed and with varied seeds; check the invariant after each iteration, not only at the end.
- **Inject scheduling**: random sleeps, a deterministic scheduler, or a harness that pauses and resumes specific points.
- **Leak checks**: task/goroutine/thread count returns to baseline after the run; no open handles, timers, sockets or locks.
- **Capacity checks**: queue depth stays bounded under overload; rejection is counted; latency stays within the stated objective; memory plateaus instead of climbing.
- **Cancellation checks**: a cancelled parent cancels children within the deadline; resources are released; the shutdown test finishes.

Record each stress run so another engineer can repeat it:

```text
model:        threads/tasks, shared state, invariant
command:      exact test command with race detector and seed
iterations:   count and pass/fail split
environment:  OS, runtime version, CPU count, limits
observed:     failure stack, queue depth, memory high-water
not covered:  schedulers, platforms or capacities not exercised
```

Complete when the model is written, the change is minimal and reviewed against the invariants, the deterministic and stress tests pass with recorded parameters, and the remaining unverified cases are named. Do not claim a race detector, stress run or benchmark passed unless it ran and the output was seen.

## Related first-party skills

Load only what the task needs; a related skill is not a transitive dependency.

- `software-engineering` — parent workflow, risk classes and reporting conventions.
- `software-engineering-debugging` — when the symptom is intermittent and the cause is unknown.
- `software-engineering-error-handling` — when failure propagation, retries or user-visible errors are the subject.
- `software-engineering-implementation` — when the concurrency design is settled and the change is routine.
- `performance` and its children — when contention, latency or throughput must be measured.
- `testing` — when the strategy for stress, fuzz or property tests needs design.
- `security` and `security-secrets` where ready — when shared buffers, debug endpoints or dumps can expose data.
- `git` and `git-worktrees` where ready — to isolate a stress run or bisect a regression.
- `linux` and `observability-logging` where ready — for threads, limits and production signals.

## External recommendations

None. The catalog lists no external recommendation for this skill, and none is needed: concurrency correctness depends on the project's runtime, memory model and tests, which are covered by the primary sources below and the first-party family workflow.

Recommendations are optional, disabled by default and never bundled. If one is later listed, name its exact ID and keep the first-party fallback above.

## Sources

- *The Go Memory Model*, Go project, version of June 6, 2022, https://go.dev/ref/mem — happens-before, data races, DRF-SC.
- *Go Concurrency Patterns: Pipelines and cancellation*, Sameer Ajmani, 13 March 2014, https://go.dev/blog/pipelines — bounded work, explicit cancellation and goroutine leaks.
- *Data Race Detector*, Go project, https://go.dev/doc/articles/race_detector — `-race` usage and limits.
- *Coroutines and tasks*, Python 3.15.2 documentation, https://docs.python.org/3/library/asyncio-task.html — cancellation, `TaskGroup`, timeouts.
- *Backpressuring in Streams*, Node.js Learn, https://nodejs.org/learn/modules/backpressuring-in-streams — `write()` return value, `drain`, bounded buffering.
- *Package java.util.concurrent*, Java SE 21 & JDK 21 API, Oracle, https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html — executors, blocking queues, synchronizers, happens-before.
- *Jepsen Analyses*, Jepsen LLC, https://jepsen.io/analyses — generative, fault-injecting tests checked against a model.

All sources opened 2026-12-08. Documentation pages track the current release and may change; pin the version you actually tested against.

## Reference map

| File | Load when |
|---|---|
| `references/method.md` | Building the concurrency model, classifying a defect, or deciding lock versus lock-free versus message passing |
| `references/patterns.md` | Choosing primitives, bounding queues, propagating cancellation, or building a reproducible stress harness |
| `references/failure-modes.md` | Diagnosing a hang, race, leak or overload, and recovering without losing evidence |
| `references/sources.md` | Checking which source supports a claim, or recording a new one with its version and date |
