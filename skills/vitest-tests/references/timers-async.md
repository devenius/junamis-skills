# Timers and async

## Fake timers

```ts
import { afterEach, beforeEach, vi } from 'vitest'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})
```

Common controls:

| API | Use |
|---|---|
| `vi.advanceTimersByTime(ms)` | Run synchronous timer callbacks up to `ms` |
| `vi.advanceTimersByTimeAsync(ms)` | Same, but flush microtasks between timers |
| `vi.advanceTimersToNextTimer()` | Step to the next scheduled callback |
| `vi.runAllTimers()` | Drain all timers; can loop forever with intervals |
| `vi.runAllTimersAsync()` | Async drain; use when callbacks await |
| `vi.runOnlyPendingTimers()` | Run what is scheduled now, not what it schedules |
| `vi.getTimerCount()` | How many timers remain |
| `vi.setSystemTime(date)` | Fix `Date`/`Temporal` now |
| `vi.useRealTimers()` | Restore |

`vi.setSystemTime` does not reset automatically, and `vi.useFakeTimers` also changes `Date`. Restore both.

## Why a timer test hangs

A fake-timer test usually hangs because a promise is pending and nothing flushes its microtask:

```ts
const debounced = debounce(save, 100)

it('saves once', async () => {
  debounced()
  await vi.advanceTimersByTimeAsync(100) // flushes the awaited callback
  expect(save).toHaveBeenCalledTimes(1)
})
```

- `advanceTimersByTime` runs callbacks synchronously; if a callback awaits, the continuation sits in the microtask queue.
- The async variants await pending microtasks between timer steps.
- If the code awaits a timer that was never scheduled, no amount of advancing helps. Count timers first.
- Do not mix real `Date`/`performance.now` with fake timers unless you set the system time.

## Await discipline

- `await` every `user-event` call and every state update that triggers async work.
- Use `findBy*` queries instead of sleeping.
- Use `vi.waitFor` / `vi.waitUntil` for bounded polling:

```ts
await vi.waitFor(() => expect(status()).toBe('ready'))
await vi.waitUntil(() => queue.length === 0)
```

- `expect.poll` is the assertion-level equivalent. Both advance fake timers automatically while waiting.
- Avoid `setTimeout(0)` and arbitrary sleeps. They hide races and slow the suite.

## Concurrency

`test.concurrent` runs tests in the same worker with `Promise.all`, bounded by `maxConcurrency`. It helps only when tests wait on I/O. Each concurrent test needs independent data and its own mocks; shared module state will race. Use `test.each` for data-driven cases and `expect.soft` to collect several independent assertion failures.

## Quick diagnosis

1. Is a timer still pending? `vi.getTimerCount()`.
2. Is the promise awaited? Add `await` and use the async timer API.
3. Is the callback awaiting something that never resolves?
4. Does the test pass with real timers? If yes, it is a time-control bug, not a logic bug.
5. Does it pass alone but hang in the suite? Check leaked timers from a previous test.
