# Failure modes

## Diagnosing

| Symptom | First check | Then |
|---|---|---|
| Hang | Thread and task stacks; pending tasks; lock ownership | `faulthandler.dump_traceback_later`, `py-spy dump`, asyncio debug mode |
| Race | Shared mutable state; missing lock; GIL assumption | Add a barrier to reproduce; make data immutable |
| Memory growth | Task or queue count; caches; retained results | `tracemalloc`, `objgraph`; bound structures |
| Loop stall | A synchronous call inside a coroutine | Move it to a thread or executor |
| Slow shutdown | Non-daemon threads; unjoined executor | Explicit shutdown and join with timeout |
| Flaky test | `sleep`-based timing | Use events, barriers or a fake clock |

## Reproducing a race

A race that only appears under load is hard to trust. Make it deterministic:

- insert `asyncio.Event` or `threading.Barrier` at the suspected interleaving;
- run the operation many times in a loop;
- run on both the GIL build and the free-threaded build when relevant;
- capture the failing schedule in the regression test.

## Common mistakes

- Creating a task without keeping a reference.
- Catching `BaseException` and dropping `CancelledError`.
- Sharing a database session or file handle across tasks.
- Assuming `dict`/`list` compound operations are atomic.
- Using `time.sleep` instead of `await asyncio.sleep` in a coroutine.
- Forking after threads have started.
- Leaving an executor unclosed.

## Reporting blocked work

When the failure cannot be reproduced, report:

1. the commands attempted and their output;
2. the evidence that exists (logs, stacks, counts);
3. the hypothesis and the cheapest next experiment;
4. that the issue is unverified, not fixed.
