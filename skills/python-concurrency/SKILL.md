---
name: python-concurrency
description: "Use when Python work involves more than one thread of control: choosing threads, processes or asyncio, reasoning about the GIL or a free-threaded build, structuring asyncio tasks with TaskGroup and timeout, propagating cancellation, offloading blocking work with run_in_executor or to_thread, applying backpressure, diagnosing a race or deadlock, or testing async code. Leaves language semantics and packaging to their own skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: python
  category: languages
  kind: capability
---

# Python concurrency

## Purpose and activation

Use this skill to design, review and debug concurrent Python. The core question is always the same: which execution model matches the workload, and who owns the lifetime of each unit of work? Python offers three models with different sharing, failure and cancellation semantics, and the GIL changes their performance but not their correctness rules.

The outcome is a bounded, cancellable design with an explicit owner for every task, thread and process, verified by a test that exercises the concurrent path.

Activate when:

- choosing between `asyncio`, `threading`, `multiprocessing` or `concurrent.futures`;
- an event loop stalls, a task is never cancelled, or shutdown hangs;
- a race, deadlock or memory growth appears only under concurrency;
- moving blocking I/O or CPU work off the loop with `asyncio.to_thread` or `run_in_executor`;
- an unbounded queue or task fan-out needs backpressure;
- writing or fixing tests for async code;
- deciding whether a free-threaded build changes the design.

## When not to use

- **Single-threaded semantics, protocols, exceptions, decorators:** use `python-language`.
- **Environments, dependencies, build backends:** use `python-packaging`.
- **Interpreter or toolchain selection:** start with `python`.
- **Framework-specific async behaviour (Django async views, FastAPI dependencies):** use `django`, `fastapi` or `fastapi-concurrency`.
- **Database connection pools and transactions:** use `sqlalchemy` (planned) or `database-*`.
- **Queue or worker infrastructure (Celery, queues, brokers):** use the relevant `backend-*` or `message-queues-design` skill.
- **General concurrency theory or review process:** use `software-engineering-concurrency`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Interpreter | `python -VV`; whether it is a free-threaded build (`sysconfig.get_config_var("Py_GIL_DISABLED")`, `sys._is_gil_enabled()`). |
| Dependencies | The async framework or library in use (asyncio, anyio, trio), executor libraries, and their versions. |
| Existing model | Threads, processes, asyncio, or a mix; how tasks are created and awaited; whether there is a shared event loop. |
| Shared state | Locks, queues, caches, database sessions, and anything mutated across tasks or threads. |
| Tests | The async test plugin (`pytest-asyncio`, `anyio`, `pytest-trio`) and how the suite runs the loop. |
| Workload | I/O-bound or CPU-bound; expected concurrency; latency and throughput targets. |
| Acceptance | A reproducible race or hang, a cancellation test, a bounded-queue assertion, or a throughput comparison. |

## Workflow

1. **Classify the workload.** I/O-bound with many waits → asyncio (or threads for blocking libraries). CPU-bound → processes (or a free-threaded build only when dependencies support it). Blocking third-party I/O inside async code → a thread executor.
2. **Record the baseline.** Measure current latency/throughput, and reproduce the failure deterministically if possible.
3. **Choose the model with a decision table** (below), not by habit.
4. **Define ownership.** Every `Task`, `Thread` and `Process` has a creator responsible for joining, cancelling or shutting it down.
5. **Bound the work.** Use a semaphore, bounded queue or fixed executor to apply backpressure.
6. **Make cancellation correct.** Use `TaskGroup`/`timeout`, keep `CancelledError` propagating, and use `finally` for cleanup.
7. **Test the concurrent path.** Use a deterministic test (event, barrier, fake clock) rather than `sleep`.
8. **Report.** State the model chosen, the evidence, and what was not measured.

### Safe defaults

- Start with the simplest model that meets the workload: threads for blocking I/O, processes for CPU-bound Python, asyncio for many simultaneous waits.
- Bound everything: executor size, queue size, task count and request size.
- Prefer structured primitives (`TaskGroup`, `timeout`, executor context managers) over manual bookkeeping.
- Test on the build the project actually deploys, and on the free-threaded build only when the project claims to support it.

### Model selection

| Workload | Model | Why |
|---|---|---|
| Many network waits | asyncio | One thread, cheap tasks, cancellation |
| Blocking library I/O | `asyncio.to_thread` / executor | Keeps the loop free |
| CPU-bound pure Python | `multiprocessing` / `ProcessPoolExecutor` | Separate interpreters, no GIL sharing |
| CPU-bound in C/native libraries | Threads may help if the library releases the GIL | Verify the library's behavior |
| Shared-memory-heavy parallelism | Threads, or free-threaded build | Avoid pickling; but protect shared state |
| Simple background worker | `Thread` or `ThreadPoolExecutor` | Lower complexity than a loop |

## Correctness, security and operations

- **The GIL is not a lock.** It serialises bytecode but does not make compound operations atomic (`x += 1`, check-then-act). Use `threading.Lock` for shared mutable state, on GIL and free-threaded builds alike.
- **Free-threaded builds remove the serialisation, not the need for locks.** They are officially supported from 3.14 (PEP 779), but third-party C extensions may re-enable the GIL or not be thread-safe. Confirm `sys._is_gil_enabled()` and the dependency's support before claiming parallel speedup.
- **Never block the event loop.** A `time.sleep`, synchronous HTTP call, heavy CPU loop or blocking database driver in a coroutine stalls every task. Use `await asyncio.to_thread(...)` or an executor.
- **Own every task.** Keep a reference; an unreferenced task can be garbage-collected mid-flight. Prefer `asyncio.TaskGroup` (3.11+), which awaits children and cancels siblings on failure.
- **Use timeouts structurally.** `async with asyncio.timeout(seconds):` (3.11+) cancels the enclosed work. Catch `TimeoutError`, do not swallow it.
- **Cancellation is cooperative.** `CancelledError` is delivered at `await` points. Do not catch `BaseException`; if you catch it for cleanup, re-raise. Shield only genuinely uninterruptible cleanup with `asyncio.shield`, and understand it does not stop the outer cancellation.
- **Backpressure is mandatory.** An unbounded `create_task` loop or `Queue()` grows without limit. Use `asyncio.Semaphore`, a bounded `Queue(maxsize=...)` or a fixed executor.
- **Executors are bounded and must be shut down.** The default `ThreadPoolExecutor` size is `min(32, (os.cpu_count() or 1) + 4)`; pass `max_workers` deliberately and call `shutdown(wait=True)`.
- **Processes pay serialisation costs.** Arguments and results are pickled; large objects and non-picklable handles are a common failure. Initialise per-process state once, not per task.
- **Protect against denial of service.** Cap concurrency, queue size and request bodies; do not let a client create unbounded tasks.
- **Locks have an order.** Acquire multiple locks in one documented order to avoid deadlock; prefer one lock or a queue.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Event loop blocked | Heartbeat or latency spikes; one slow coroutine | Move the blocking call to a thread |
| Task never awaited | "Task was destroyed but it is pending" | Store and await the task; use `TaskGroup` |
| Cancellation swallowed | Task keeps running after timeout | Re-raise `CancelledError`; remove broad excepts |
| Deadlock | Two locks acquired in opposite order; queue join waits on itself | Fix lock order; use timeouts; inspect stacks |
| Race | Nondeterministic result under load | Add a lock or make data immutable; stress test with a barrier |
| Unbounded memory | Task or queue count grows with load | Add a semaphore or bounded queue |
| Executor never shuts down | Process hangs at exit | Use a context manager or `shutdown(wait=True)` |
| GIL assumption on free-threaded build | Race appears only on `3.14t`/`3.15t` | Add explicit synchronisation; test both builds |
| Flaky async test | `sleep`-based timing | Use events, `asyncio.Event`, fake clock or `anyio` |
| Unverified speedup | No measurement | Benchmark with a stated method; report `unmeasured` |

When a required interpreter, build or dependency is unavailable, stop and report the exact command attempted. Never claim a race test, benchmark or async suite passed when it was not run.

## Verification and completion criteria

```bash
python -VV
python -c "import sys, sysconfig; print(sysconfig.get_config_var('Py_GIL_DISABLED'), sys._is_gil_enabled() if hasattr(sys,'_is_gil_enabled') else None)"
python -X dev -m pytest -q                    # dev mode enables asyncio debug checks
python -m pytest tests/test_concurrency.py -q
PYTHONASYNCIODEBUG=1 python -m pytest -q
```

Complete when:

- the interpreter build and chosen concurrency model are recorded;
- every task, thread and process has a documented owner and shutdown path;
- cancellation propagates and cleanup runs in `finally`/`async with`;
- concurrency is bounded by a semaphore, queue or executor size;
- a test exercises the concurrent path without `sleep`-based timing, or the limitation is stated;
- shared state is protected and the test passes on the project's build (both builds when free-threading is claimed);
- no unrun race test, benchmark or async suite is reported as passed.

## Related first-party skills

- `python` — family entry for interpreter and environment discovery.
- `python-language` — protocols, exceptions and `BaseException` semantics that cancellation depends on.
- `python-packaging` — dependencies and environments for async libraries.
- `fastapi-concurrency` (when working in FastAPI) and `django` async views.
- `software-engineering-concurrency` — general concurrency reasoning and review.
- `testing` and `testing-unit` — test strategy beyond the async fixture.

## External recommendations

None. The asyncio, threading and multiprocessing documentation and the free-threading HOWTO are the authority. No external skill is required, bundled or silently applied.

## Sources

- `asyncio` documentation, version 3.15.2 (TaskGroup, timeout, cancellation). Accessed 2026-12-08. https://docs.python.org/3/library/asyncio.html
- `threading` and `multiprocessing` documentation. Accessed 2026-12-08. https://docs.python.org/3/library/threading.html and https://docs.python.org/3/library/multiprocessing.html
- `concurrent.futures` documentation. Accessed 2026-12-08. https://docs.python.org/3/library/concurrent.futures.html
- Python support for free threading. Accessed 2026-12-08. https://docs.python.org/3/howto/free-threading-python.html
- PEP 703 and PEP 779. Accessed 2026-12-08. https://peps.python.org/pep-0703/ and https://peps.python.org/pep-0779/
- Status of Python versions. Accessed 2026-12-08. https://devguide.python.org/versions/

## Reference map

| File | Load when |
|---|---|
| [GIL and free-threading](references/gil-and-free-threading.md) | Deciding whether a build changes the design or interpreting a race |
| [asyncio](references/asyncio.md) | Structuring tasks, timeouts, cancellation, executors and async tests |
| [Threads and processes](references/threads-and-processes.md) | Choosing and bounding thread or process pools, locks and queues |
| [Failure modes](references/failure-modes.md) | Diagnosing hangs, races, leaks and flaky tests |
| [Sources](references/sources.md) | Checking which page or version supports a claim |
