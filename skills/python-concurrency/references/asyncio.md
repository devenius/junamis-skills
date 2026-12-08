# asyncio

## Structure

```python
import asyncio

async def fetch(session, url: str) -> bytes:
    async with session.get(url) as response:
        return await response.read()

async def main() -> None:
    async with asyncio.TaskGroup() as tg:
        tg.create_task(fetch(session, a))
        tg.create_task(fetch(session, b))

asyncio.run(main())
```

- `asyncio.run` creates and closes the loop; call it once at the program edge.
- `TaskGroup` (3.11+) awaits all children and cancels siblings if one fails, raising an `ExceptionGroup`.
- `asyncio.Runner` (3.11+) manages a loop across several `run` calls.

## Timeouts

```python
async with asyncio.timeout(5):
    data = await slow_call()
```

- `asyncio.timeout` (3.11+) cancels the enclosed work and raises `TimeoutError` on exit.
- `asyncio.wait_for` is the older primitive; it wraps a single awaitable.
- Catch `TimeoutError` explicitly; do not let a broad `except Exception` hide it.

## Cancellation

- `CancelledError` is a `BaseException` (3.8+). A bare `except Exception` does not catch it, but `except BaseException` does.
- Cancellation is delivered at `await` points. CPU-bound code that never awaits cannot be cancelled promptly.
- In cleanup, re-raise: `except asyncio.CancelledError: cleanup(); raise`.
- `Task.cancel()` requests cancellation; `Task.uncancel()` and `Task.cancelling()` (3.11+) support structured scopes. Prefer `TaskGroup`/`timeout` over manual bookkeeping.
- `asyncio.shield()` protects an inner awaitable from outer cancellation but does not make it uncancellable forever; use it only for critical cleanup.

## Executors and blocking work

```python
result = await asyncio.to_thread(blocking_io, arg)          # 3.9+
loop = asyncio.get_running_loop()
result = await loop.run_in_executor(pool, cpu_or_blocking, arg)
```

- `to_thread` uses the default executor; create a dedicated `ThreadPoolExecutor` when isolation or sizing matters.
- Never call `time.sleep`, synchronous HTTP, or a blocking driver directly in a coroutine.
- CPU-bound work belongs in a `ProcessPoolExecutor`, not a thread executor.

## Backpressure

```python
sem = asyncio.Semaphore(10)

async def bounded(url: str) -> None:
    async with sem:
        await fetch(url)

queue: asyncio.Queue[bytes] = asyncio.Queue(maxsize=100)
```

- `Semaphore` bounds concurrency; `Queue(maxsize=...)` bounds buffering and makes producers wait.
- Avoid creating all tasks at once for an unbounded input.

## Testing async code

```python
import pytest

@pytest.mark.asyncio
async def test_cancellation() -> None:
    started = asyncio.Event()
    async def work() -> None:
        started.set()
        await asyncio.sleep(3600)
    task = asyncio.create_task(work())
    await started.wait()
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task
```

- Choose one plugin (`pytest-asyncio`, `anyio` or `pytest-trio`) and configure its mode.
- Use `asyncio.Event`, barriers and fake clocks instead of `sleep`.
- `-X dev` and `PYTHONASYNCIODEBUG=1` surface slow callbacks and unawaited coroutines.
- Assert on observable state, not on timing.

## Common asyncio pitfalls

| Pitfall | Result | Fix |
|---|---|---|
| Fire-and-forget `create_task` | Task garbage-collected or error lost | Keep a reference; use `TaskGroup` |
| Blocking call in a coroutine | Whole loop stalls | `to_thread`/executor |
| `await` inside a lock held too long | Contention, deadlock | Narrow the critical section |
| Mixing `asyncio` and `trio`/`anyio` backends | Runtime errors | Pick one backend |
| Awaiting a non-awaitable | `TypeError` | Check the function is `async def` |
