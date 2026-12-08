# Concurrency method

Use this reference when the main workflow needs a concrete model, a classification, or a justification for choosing one synchronization style over another.

## 1. Build the model before touching code

Write a small table, not a diagram you cannot check:

| Execution unit | Owns | Reads | Writes | Blocking calls |
|---|---|---|---|---|
| request handler | request buffer | cache | audit log | database, HTTP |
| worker pool (N) | job | shared index | result queue | queue take |
| reaper | timer | registry | registry | lock |

Then state:

- **Invariants** in one line each: "balance never negative", "exactly one worker processes a job", "a cancelled request stops within 2 s".
- **Critical sections**: the smallest region where an invariant can be broken.
- **Lifetime**: who creates each object, who may outlive whom, and who destroys it.
- **Ordering edges** you actually rely on, and the primitive that establishes each one.

If you cannot fill the table, you do not yet understand the concurrency; read the entry points and the call graph before changing anything.

## 2. Classify the defect

| Class | Signature | Typical evidence |
|---|---|---|
| Data race | Two accesses, one a write, no happens-before | Race detector report, torn value |
| Atomicity violation | Check-then-act across a yield or lock release | Duplicate insert, lost update |
| Ordering violation | Assumes A before B with no edge | Stale read, use after close |
| Deadlock | Cycle of waiters | Thread dump with circular wait |
| Livelock | State changes but no progress | CPU busy, counters unchanged |
| Starvation | One party never scheduled | Uneven queue or lock acquisition |
| Leak | Task or buffer outlives use | Growing count, memory plateau rising |
| Backpressure failure | Producer outruns consumer | Queue depth and memory climb |

A single symptom can be several classes. "Hangs sometimes" may be deadlock, livelock, a lost wakeup, or a blocked send with no receiver.

## 3. Choose the synchronization style

Use the first row that fits; move down only when the reason is recorded.

| Approach | Use when | Cost and risk |
|---|---|---|
| No sharing (copy or own) | Each unit can have its own data | Memory duplication |
| Immutable value | Readers far outnumber writers | Allocation, publication must be safe |
| Confinement | State belongs to one thread, actor or event loop | Queue hop, ownership handoff |
| Message passing, bounded | Work flows between units | Backpressure policy, lost message handling |
| Lock (mutex) | Short critical section over mutable state | Contention, deadlock if nested, priority inversion |
| Reader-writer lock | Read-heavy, long reads, rare writes | Writer starvation depending on implementation |
| Semaphore | Limit concurrent access to a resource | Leaks if release is not guaranteed |
| Atomic / concurrent collection | Single word or proven data structure | ABA, ordering, hard to reason about |
| Software transaction or actor runtime | Coarse state transitions under contention | Retry, runtime dependency |

Lock-free is not "faster" by default. Use it when a lock is measured as the bottleneck, when the critical section must not block a real-time path, or when the platform provides a proven concurrent type. A hand-written lock-free algorithm needs a linearizability argument, a memory-ordering argument, and a test strategy that can actually explore interleavings.

## 4. Design the change

1. State the invariant and where it is enforced.
2. Choose the narrowest guard and the shortest critical section.
3. Define lock order if more than one lock exists, and write it next to the locks.
4. Decide the overflow policy for every queue: block, reject, shed oldest, or drop newest, each with a metric.
5. Define cancellation points and cleanup for every owned resource.
6. Define shutdown: stop accepting, drain to a deadline, cancel, force, report.
7. Define idempotency for every retryable effect.
8. Write the test that fails now and the stress run that will guard it.

## 5. Reason about progress

- **Deadlock**: remove cycles by ordering, use timeouts, or eliminate hold-and-wait.
- **Livelock**: add randomized backoff, bound retries, and change the retry condition.
- **Starvation**: use fair locks or queues where the platform offers them; otherwise alternate turns.
- **Lost wakeup**: check the predicate in a loop under the same lock that guards the condition; never wait unconditionally.
- **Priority inversion**: shorten the critical section or use a priority-inheriting primitive.

## 6. Reading someone else's concurrent code

Ask, in order:

1. What is the shared state, and is every access under the same guard?
2. Does a lock protect more or less than its comment claims?
3. Can a blocking call happen while holding a lock?
4. Is a task started without a handle, and can it outlive its owner?
5. What happens on cancellation, error and shutdown, not only success?
6. Is any queue unbounded, and what limits the producer?
7. Can a retry duplicate an effect?
8. Which invariant is never checked in a test?

Concurrency reviews are more productive when you write down the interleaving you fear, then look for the edge that prevents it.
