# Async behaviour and fake timers

## Async patterns

```
await expect(load()).resolves.toEqual({ ok: true })
await expect(load()).rejects.toThrow('timeout')

await expect(async () => {
  await save()
}).rejects.toThrow(ValidationError)
```

- Always `await` a promise the test depends on; a floating promise means the assertion may run first.
- `resolves` / `rejects` unwrap a promise; forgetting `await` makes them useless.
- For rejection tests, add `expect.assertions(1)` (or use `rejects`) so a non-rejecting code path cannot pass silently.
- `done` callbacks: call exactly once, never mix with a returned promise. If `done` is never called, the test times out rather than failing clearly. Prefer returning/awaiting a promise.

## Distinguishing slow from hung

- Slow: the promise eventually settles; a longer timeout would pass.
- Hung: a pending promise, an unflushed microtask or a timer that never advances; a longer timeout only delays the failure.

Diagnose with `--detectOpenHandles`, `--runInBand` and logging around the awaited step. Do not raise `testTimeout` to hide a hang.

## Fake timers

```
jest.useFakeTimers()
jest.setSystemTime(new Date('2026-12-08T00:00:00Z'))

jest.advanceTimersByTime(1000)
jest.runOnlyPendingTimers()
jest.runAllTimers()          // dangerous with recurring timers
jest.useRealTimers()
```

- Modern fake timers (the default, backed by `@sinonjs/fake-timers`) fake many APIs; `doNotFake` keeps some real. Legacy timers fake fewer.
- `runAllTimers` loops forever on a recurring timer; prefer `advanceTimersByTime` or `runOnlyPendingTimers`.
- `jest.getTimerCount()` tells you what is pending.
- Configure defaults with `fakeTimers` in config; a global fake-timer default can break unrelated async tests.

## Flushing microtasks

Timers and promises interact. After advancing, let the microtask queue drain:

```
jest.advanceTimersByTime(1000)
await Promise.resolve()   // or await the code under test
expect(callback).toHaveBeenCalled()
```

With modern timers, some APIs (such as `queueMicrotask` or `process.nextTick`) may be faked too; check `doNotFake` for the installed major.

## Retry/backoff example

```
jest.useFakeTimers()
const send = jest.fn()
  .mockRejectedValueOnce(new Error('503'))
  .mockResolvedValueOnce('ok')

const promise = withRetry(send, { baseMs: 100 })
await jest.advanceTimersByTimeAsync(100)   // advance and flush
await expect(promise).resolves.toBe('ok')
expect(send).toHaveBeenCalledTimes(2)
jest.useRealTimers()
```

`advanceTimersByTimeAsync` (where available) advances and awaits pending microtasks, which avoids most manual flushing. Confirm it exists in the installed major.

## Open handles

`--detectOpenHandles` reports servers, pools, intervals and unref'd resources. Close them in `afterAll` (database pool, HTTP server, message client) rather than leaving the process to exit late. An unref'd interval is sometimes acceptable; a leaked connection is not.

## Rules

- Restore real timers in `afterEach` when enabling them per test.
- Never sleep in a test; advance time deterministically.
- Prove the async test can fail: reject the promise path once and watch it go red.
