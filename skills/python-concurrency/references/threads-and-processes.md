# Threads and processes

## Choosing

- **Threads** share memory and are cheap to start. Use them for blocking I/O and for native code that releases the GIL.
- **Processes** have separate memory and interpreters. Use them for CPU-bound pure-Python work. Costs: pickling, start-up time, and no shared mutable state.
- **asyncio** is single-threaded cooperative concurrency. Use it for many I/O waits in one process.

## Threads

```python
from concurrent.futures import ThreadPoolExecutor

with ThreadPoolExecutor(max_workers=8) as pool:
    results = list(pool.map(fetch, urls))
```

- The executor context manager joins the workers on exit.
- The default maximum is `min(32, (os.cpu_count() or 1) + 4)`; set `max_workers` from the workload, not by habit.
- Exceptions surface from `future.result()` or when iterating the results.
- Daemon threads do not block process exit, but they are not joined and may be killed mid-work. Prefer explicit shutdown.

## Locks and shared state

```python
import threading

lock = threading.Lock()
with lock:
    balance += amount
```

- A `Lock` is not reentrant; `RLock` is, at the cost of hiding re-entry bugs.
- Acquire multiple locks in one documented order or use a single lock.
- `Condition` for wait/notify, `Event` for one-shot signalling, `Queue` for hand-off.

## Processes

```python
from concurrent.futures import ProcessPoolExecutor

def work(chunk: list[int]) -> int:
    return sum(x * x for x in chunk)

if __name__ == "__main__":            # required on spawn-based platforms
    with ProcessPoolExecutor() as pool:
        totals = list(pool.map(work, chunks))
```

- Arguments and results cross a pickle boundary; define work at module top level.
- Use the `if __name__ == "__main__":` guard: Windows and macOS default to the spawn start method.
- Initialise expensive per-process state with an `initializer`.
- `multiprocessing.shared_memory` avoids copies for large buffers, with manual lifetime management.

## Queues and backpressure

- `queue.Queue(maxsize=N)` blocks producers when full; `SimpleQueue` is unbounded.
- `multiprocessing.Queue` serialises items; large payloads are slow.
- Always drain and join queues on shutdown, with sentinels for workers.

## Shutdown

1. Stop accepting new work.
2. Signal workers (sentinel or event).
3. Join with a timeout.
4. Shut down executors with `wait=True`.
5. Log and report anything that did not stop.

A process that hangs at exit usually has a non-daemon thread, an unjoined queue feeder thread, or an executor that was never shut down.
