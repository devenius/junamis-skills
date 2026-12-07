# Event loop, async I/O and streams

## When to load this reference

Load for ordering surprises, loop stalls, libuv pool contention, stream hangs, backpressure, abort propagation or stream tests. Load the worker/lifecycle reference when the fix is parallelism or process teardown instead.

## Event loop in the order Node.js uses

```text
   ┌───────────────────────────┐
┌─>│           timers          │  setTimeout / setInterval callbacks
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │     pending callbacks     │  some deferred system callbacks
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │       poll                │  I/O events; may block for work
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │       check               │  setImmediate callbacks
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │    close callbacks        │  socket close, etc.
│  └─────────────┬─────────────┘
└────────────────┘
```

Between operations, Node.js drains the `process.nextTick` queue and then promise microtasks. `process.nextTick` callbacks run before promise continuations queued in the same turn. Both run to completion, so a recursive `nextTick` or a chain of microtasks can starve timers and I/O.

Important consequences:

- `setTimeout(fn, 0)` is a timer threshold, not an immediate call. It may run after I/O, and the poll phase controls when timers run.
- `setImmediate` runs in the check phase, after poll. It is not "immediate" relative to `nextTick` or microtasks.
- Since libuv 1.45.0 (Node.js 20), timers run after poll in each iteration, with one timer pass before entering the loop. Advice written for older lines about timer/`setImmediate` ordering may not hold.
- A long synchronous callback delays everything. There is no preemption.
- `await` yields to microtasks, not to the poll phase. A tight `await` loop can still starve I/O.

### Measure before blaming the loop

```js
import { monitorEventLoopDelay } from 'node:perf_hooks';

const histogram = monitorEventLoopDelay({ resolution: 20 });
histogram.enable();
setTimeout(() => {
  histogram.disable();
  console.log({
    p50ms: histogram.percentile(50) / 1e6,
    p99ms: histogram.percentile(99) / 1e6,
    maxms: histogram.max / 1e6
  });
}, 5000).unref();
```

Report the resolution, window, load and Node version with the number. A lag sample without a load description is not evidence.

### libuv pool

The default pool has 4 threads. It serves filesystem operations, DNS lookup (`dns.lookup`), crypto work such as `pbkdf2`, and zlib. Saturated pool threads delay operations that look unrelated. Check concurrency and per-operation latency before changing `UV_THREADPOOL_SIZE`; a larger pool can increase memory and contention.

## Abort and cancellation

```js
const controller = new AbortController();
request.on('close', () => controller.abort());

await pipeline(source, transform, destination, { signal: controller.signal });
```

- Create one scope-owned controller per request or job.
- Pass `signal` to fetch, database drivers, `timers/promises` and streams.
- Distinguish caller cancellation (`AbortError`) from a real failure when mapping to a response or retry.
- Abort on shutdown as well as client disconnect; otherwise drain waits for work that no one needs.

## Streams

| Kind | Use | Examples |
|---|---|---|
| Readable | A source of data | `fs.createReadStream`, HTTP request, `Readable.from` |
| Writable | A destination | `fs.createWriteStream`, HTTP response, socket |
| Duplex | Both sides independent | `net.Socket` |
| Transform | Duplex that maps input to output | `zlib.createGzip`, parser, redactor |

- Non-object streams carry strings, `Buffer`, `TypedArray` or `DataView`. Object mode carries any value except `null`, and `highWaterMark` counts objects.
- Choose one consumption style: `'data'`, `read()`, `pipe()` or async iteration. Mixing them produces surprising flow.
- `highWaterMark` is the buffering threshold. It is not a hard memory limit; enforce payload limits separately.
- `readable.setEncoding('utf8')` changes chunk type and can affect the effective high-water mark for multi-byte text.

### Backpressure

```js
import { once } from 'node:events';

async function writeAll(writable, chunks) {
  for (const chunk of chunks) {
    if (!writable.write(chunk)) {
      await once(writable, 'drain');
    }
  }
  writable.end();
  await once(writable, 'finish');
}
```

`write()` returning `false` means stop producing until `'drain'`. Ignoring it buffers without limit. A slow client can then pin memory; the Node.js stream docs describe this as remotely exploitable when a socket never drains.

Prefer `pipeline` over a hand-written loop:

```js
import { pipeline } from 'node:stream/promises';

await pipeline(
  request,
  async function* (source) {
    for await (const chunk of source) {
      yield redact(chunk);
    }
  },
  response,
  { signal: controller.signal }
);
```

`pipeline` destroys all streams on error, propagates the error, waits for cleanup and supports web streams on lines that provide it. `pipe()` does not forward destination errors to the source, so a failed destination can leave the source running.

### Completion and cleanup

- `finished(stream)` resolves when the stream is no longer readable or writable; use `{ cleanup: true }` when dangling listeners matter.
- A transform that throws must call the callback with the error or let `pipeline` destroy the chain. Do not swallow it and leave the response open.
- Client disconnect emits `close`/`aborted` on the request. Destroy the source and abort downstream work.
- `ERR_STREAM_PREMATURE_CLOSE` usually means the consumer stopped early. Decide whether that is success (client went away) or failure (unexpected truncation) and handle it explicitly.
- `ERR_STREAM_WRITE_AFTER_END` means the code wrote after `end()`. Fix the state machine; do not catch and ignore it.
- `ERR_STREAM_DESTROYED` means a write raced with destruction. Await shutdown or check `writable`/`destroyed` before writing.

### Web streams

`Readable.fromWeb()` / `Readable.toWeb()` and the writable equivalents convert between Node and WHATWG streams. Convert at the boundary and keep one model inside a component. Conversion does not remove backpressure obligations, and abort signals must be wired deliberately.

## Testing streams

Test the failure path, not only the happy path:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable, Transform, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

test('pipeline destroys the chain when a transform throws', async () => {
  const boom = new Transform({
    transform(chunk, enc, cb) { cb(new Error('boom')); }
  });
  const source = Readable.from(['a', 'b']);
  const sink = new Writable({ write(chunk, enc, cb) { cb(); } });
  await assert.rejects(pipeline(source, boom, sink), /boom/);
  assert.equal(source.destroyed, true);
  assert.equal(boom.destroyed, true);
  assert.equal(sink.destroyed, true);
});
```

Also test: slow consumer (backpressure), consumer that stops early (premature close), client abort (signal), and descriptor cleanup when the process exits.

## Common mistakes

- Using `readFileSync`, sync crypto or a large `JSON.parse` on the request path.
- Wrapping a callback API without handling its error argument or double-callback.
- Forgetting that `pipeline` must be awaited; an un-awaited promise hides rejection.
- Creating a transform but never consuming it; a Transform is paused until piped or read.
- Catching `error` on the destination only and assuming the source stopped.
- Treating `highWaterMark` as a hard cap and accepting unbounded user-controlled chunks.
- Adding a retry around a stream without recreating the stream; a consumed stream cannot be replayed.

## Sources

- Node.js, *The Node.js event loop, timers, and `process.nextTick()`* (checked 2026-12-07; phase order and libuv 1.45.0 / Node.js 20 change): https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick
- Node.js, *Stream* (v26.14.0; `pipeline`, `finished`, backpressure, object mode, error codes): https://nodejs.org/api/stream.html
- Node.js, *Performance hooks* (v26.14.0; `monitorEventLoopDelay`, added v11.10.0): https://nodejs.org/api/perf_hooks.html
- Node.js, *Web Streams* (v26.14.0; conversion APIs): https://nodejs.org/api/webstreams.html
