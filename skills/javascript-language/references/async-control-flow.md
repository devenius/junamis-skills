# Async control flow

## When to load this reference

Load when the defect involves ordering, rejection, cancellation or concurrency: an async function returns early, a rejection disappears, an `await` loop is too slow, a timeout does not stop the work, or a retry policy is unsafe.

## The execution order to reason from

1. Synchronous code runs to completion.
2. Promise reactions (`then`, `catch`, `finally`, `await` continuations) are queued as microtasks.
3. Microtasks drain before the next task (timer, I/O callback, render opportunity).
4. A promise executor runs synchronously; only its `resolve`/`reject` effects schedule reactions.
5. An `async` function starts synchronously and returns a promise. The first `await` yields control, even when the awaited value is not a promise.

Consequences:

- Code after an unawaited call runs before the call's continuation.
- A loop of `await` calls serialises work even when the operations are independent.
- A rejected promise with no handler is reported later, at a boundary you may not control.
- A microtask chain that keeps scheduling more microtasks can starve timers and rendering.

## Choose the combinator by failure semantics

| Need | Use | Behaviour to remember |
|---|---|---|
| All results, fail fast | `Promise.all` | Rejects on the first rejection; other operations keep running. |
| All outcomes | `Promise.allSettled` | Fulfills with `{status, value|reason}` for every input. |
| First success | `Promise.any` | Rejects with `AggregateError` only when all reject. |
| First settlement | `Promise.race` | Settles with the first fulfilment or rejection; losers are not cancelled. |
| Wrap sync/async work uniformly | `Promise.try` where supported | Captures synchronous throws as a rejection. |
| Expose resolve/reject | `Promise.withResolvers` where supported | Avoids the executor nesting when a promise must be settled elsewhere. |

`Promise.allKeyed` and `Promise.allSettledKeyed` are documented on MDN but were absent from Node.js 26.14.0 on 2026-12-07. Gate them by target support; do not assume documentation means availability.

## Bound concurrency

Serial `await` is correct when order or rate matters. When calls are independent, use a fixed pool rather than unbounded `Promise.all`:

```js
async function mapLimit(items, limit, fn, signal) {
  const results = new Array(items.length);
  let next = 0;

  async function worker() {
    while (true) {
      if (signal?.aborted) throw signal.reason ?? new Error("aborted");
      const index = next++;
      if (index >= items.length) return;
      results[index] = await fn(items[index], index);
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return results;
}
```

Properties and limits:

- The index increment is synchronous, so two workers cannot claim the same item.
- If one worker rejects, `Promise.all` rejects, but other workers continue until they observe the signal. Abort the controller in the caller, or use `allSettled` when every item must be attempted.
- `limit` must be a positive integer chosen from a measured or configured budget, not from an arbitrary large number.
- Preserve the input order in `results`; report per-item failures explicitly instead of losing them.

## Cancellation

`Promise.race` does not cancel. It only ignores the loser, which may still write, charge a card or hold a connection.

```js
// callApi is any project API that accepts an AbortSignal.
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(new Error("timeout")), 5_000);
try {
  const response = await callApi(url, { signal: controller.signal });
  return await response.json();
} finally {
  clearTimeout(timeout);
}
```

Rules:

- Pass the `AbortSignal` to every layer that can stop work.
- Distinguish caller cancellation from timeout from upstream failure; do not collapse them into one error code.
- Check `signal.aborted` before starting side effects, and let the underlying API reject with the abort reason.
- Do not abort a shared signal because one consumer finished; create a child controller per operation.
- Test that the aborted operation stops, not only that the outer promise rejects.

## Timeouts

A timeout is a policy decision, not a language feature. Set it from the operation's budget and the caller's deadline. Clear the timer in `finally`. If the underlying API does not accept an abort signal, a timeout can only stop waiting; it cannot stop the work. Say so.

## Retries

Retry only operations that are safe to repeat:

- idempotent reads, or writes with an idempotency key;
- transient failures (connection reset, rate limit with `Retry-After`, selected 5xx);
- a bounded number of attempts with exponential backoff and jitter.

Do not retry validation failures, authorization failures, non-idempotent writes without a key, or a cancellation. Log the attempt number, final error and total elapsed time; do not log the payload.

## Ownership of promises

Every promise needs one of:

- `await` or `return` in an async function;
- `.catch`/`.then` with a real handler;
- registration in a tracked background-task set that has a shutdown and cancellation path.

An intentionally detached task still needs a name and a failure reporter. A global `unhandledrejection` handler is a last-resort signal, not the owner.

Lint rules such as `no-floating-promises` and `no-misused-promises` help when the project already uses them. Do not add a new tool just for one fix.

## Common mistakes

| Mistake | Correct shape |
|---|---|
| `items.forEach(async (item) => { await save(item); })` | `await Promise.all(items.map(save))` or a bounded pool. |
| `try { doAsync(); } catch {}` | `await doAsync()` or return the promise; then handle the rejection. |
| `Promise.race([work(), timeout()])` as a timeout | Pass an `AbortSignal`; clear the timer. |
| `await` inside a `for` loop over independent calls | Bounded concurrency with per-item error reporting. |
| `new Promise(async (resolve) => ...)` | An `async` executor hides throws; make the outer function `async` instead. |
| Retry every rejection | Classify retryable errors; require idempotency. |
| `catch (e) { throw e.message; }` | `throw new Error("context", { cause: e })`. |

## Verification

- Assert the order with a small array of labels, not by reading logs.
- Assert the rejection path with the runner's `rejects` helper or `try/catch` plus an explicit failure.
- Assert cancellation by checking that the underlying operation observed the signal and did not mutate state after abort.
- Assert concurrency by measuring the maximum in-flight count, not by timing alone.
- Run the project's focused test, then its broader suite.

## Sources

- MDN, *Promise*, last modified 2026-10-26.
- MDN, *JavaScript execution model*, last modified 2026-11-02.
- Local probes on Node.js 26.14.0, 2026-12-07, for microtask ordering and combinator availability.
