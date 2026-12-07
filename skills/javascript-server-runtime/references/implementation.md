# Server runtime implementation patterns

## When to load this reference

Load when designing or reviewing server-side JavaScript and you need the concrete lifetime, stream, cancellation, concurrency or resolution pattern behind the main skill's workflow.

## Trace the lifetime first

For each request or job, write down:

1. **Creator** — what opens the file, socket, transaction, stream or child task.
2. **Owner** — which function or object is responsible for awaiting or tracking it.
3. **Canceller** — which signal or event says "stop"; who propagates it.
4. **Closer** — what releases the handle, clears the timer, closes the pool or destroys the stream.
5. **Failure path** — what happens on throw, abort, timeout, partial write and client disconnect.

Most server-runtime bugs are a missing owner or closer, not a missing library.

## Asynchronous I/O ownership

A promise-returning API is not automatically non-blocking. Filesystem and some crypto work may run on a thread pool; a synchronous parse or compression still blocks the event loop.

- Always await or return the task, or store it in an explicit tracker that is awaited at shutdown.
- Accept an `AbortSignal` at the boundary and pass it down. Do not create a controller deep in a helper that the caller cannot reach.
- Close file handles individually; a process exit is not a cleanup strategy.

```js
import { open } from 'node:fs/promises';

const handle = await open(path, 'r');
try {
  return await handle.readFile({ encoding: 'utf8' });
} finally {
  await handle.close(); // Runs on success, throw and cancellation.
}
```

Avoid:

```js
// The handler returns before the write completes; errors are unowned.
writeAuditLog(event).catch(console.error);
res.end('ok');
```

Prefer an explicit task with a signal, and decide whether the response waits for it:

```js
await writeAuditLog(event, { signal: request.signal });
res.end('ok');
```

If the write must be asynchronous, enqueue it in a durable queue and acknowledge only after enqueue; do not silently detach an unbounded promise.

## Streams and backpressure

Use a pipeline primitive so errors propagate and both sides are destroyed. In current Node.js, `stream/promises` exposes promise-based `pipeline`:

```js
import { pipeline } from 'node:stream/promises';

await pipeline(source, transform, destination, { signal });
```

Check the installed runtime's documentation: `pipeline` options and signal support vary by version. If the version lacks `{ signal }`, destroy the streams when the signal aborts and await `finished`/the pipeline promise so cleanup is observable.

`highWaterMark` controls the internal buffer threshold. It does not make buffering safe by itself; the destination must consume at the source's pace, and the source must respect backpressure.

```js
import { Transform } from 'node:stream';

function limitBytes(max) {
  let total = 0;
  return new Transform({
    transform(chunk, _encoding, callback) {
      total += chunk.length;
      if (total > max) {
        callback(new Error(`payload exceeds ${max} bytes`));
        return;
      }
      callback(null, chunk);
    },
  });
}

await pipeline(request, limitBytes(10 * 1024 * 1024), destination, { signal });
```

Rules:

- Enforce a size limit before or during the first read; do not call `readFile()` or concatenate an unbounded body.
- Use `pipeline`, not a bare `.pipe()`, when you need error propagation and teardown.
- Attach error handling to every stream; an unhandled `error` can leave the pipeline open.
- Treat premature close / aborted request as a normal cancellation path, not an internal server error.
- Await the pipeline before writing a success response. A stream that has started is not a committed response.

Async iteration is useful for transforms, but close the iterator on early exit:

```js
for await (const chunk of source) {
  if (!destination.write(chunk)) {
    await new Promise((resolve) => destination.once('drain', resolve));
  }
}
```

Web Streams are the portable option when the same code runs in multiple runtimes. Node exposes conversions such as `Readable.fromWeb()` and `Writable.toWeb()`; confirm the names and stability in the detected version. Web Streams still need explicit cancellation and error propagation; `pipeTo()` accepts a signal and `pipeThrough()` does not replace a size limit.

## Cancellation and timeouts

Create one controller per request or job, and compose the caller's signal with a timeout:

```js
function withTimeout(parent, ms) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new DOMException('Timeout', 'TimeoutError')),
    ms,
  );
  const forward = () => controller.abort(parent.reason);
  if (parent.aborted) forward();
  else parent.addEventListener('abort', forward, { once: true });
  return {
    signal: controller.signal,
    dispose() {
      clearTimeout(timer);
      parent.removeEventListener('abort', forward);
    },
  };
}

const timeout = withTimeout(request.signal, 30_000);

try {
  await work({ signal: timeout.signal });
} finally {
  timeout.dispose();
  await cleanup();
}
```

- Call `signal.throwIfAborted()` at checkpoints when an API does not accept a signal.
- Pass the signal to `pipeline`, `fetch`, database drivers, `events.once()` and other APIs that support it. Check the installed version; support is not uniform.
- Distinguish cancellation from failure. An `AbortError` caused by a client disconnect usually should not be logged as a server error.
- A timeout that only rejects the handler while the underlying I/O continues is not a timeout. Verify the resource is released.
- Use `events.once(emitter, name, { signal })` to avoid waiting forever for an event; current Node docs support the signal option.
- Do not reuse an already-aborted signal for later work; create a fresh controller per operation.

## Concurrency and ordering

`Promise.all` starts everything at once and rejects on the first failure while other work may continue. That is appropriate only for a bounded, independent set.

- Use a bounded worker pool for per-item I/O; the limit should come from the downstream capacity, not a guess.
- Use `Promise.allSettled` when every result/error must be collected.
- Serialize per key when order matters (for example one write per account), while allowing different keys to proceed in parallel.
- Do not share mutable request state at module scope. A module-level cache needs a key, a bound and an eviction policy.

```js
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;

  async function worker() {
    for (;;) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await fn(items[index], index);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  );
  return results;
}
```

If one worker rejects, `Promise.all` rejects but other workers may still be in flight. Track them or use a pool that cancels/drains on first failure according to the service's policy.

## Module resolution as the runtime performs it

Node.js ESM resolves relative and absolute specifiers as URLs and requires explicit file extensions for file paths. Bare specifiers go through `node_modules` and, when present, the package's `exports` map.

- Prefer `node:` for built-ins (`node:fs`, `node:stream`) so bundlers and readers can distinguish them from packages.
- Package subpaths are controlled by `exports`; a deep import that works with a permissive resolver can fail under a strict one.
- Conditions (`import`, `require`, `node`, `default`) select different files. A test runner may add its own conditions or aliases.
- `import.meta.resolve(specifier)` returns the resolved URL in current Node.js; older versions required a flag or returned a promise. Confirm the installed version.
- `import.meta.dirname` / `import.meta.filename` exist in current Node.js ESM; older code uses `fileURLToPath(import.meta.url)`.
- `createRequire(import.meta.url)` is the supported bridge to CJS-only APIs; do not hand-roll `__dirname`.

```bash
# Run from the deployed working directory, with the deployed module mode.
node --input-type=module -e "console.log(import.meta.resolve('pkg'))"
node -p "require.resolve('pkg')"
```

`ERR_MODULE_NOT_FOUND`, `ERR_PACKAGE_PATH_NOT_EXPORTED` and `ERR_REQUIRE_ESM` point at different layers:

| Error | Check first |
|---|---|
| `ERR_MODULE_NOT_FOUND` | Extension, relative path, installed package, working directory, test alias. |
| `ERR_PACKAGE_PATH_NOT_EXPORTED` | The package's `exports` map; the subpath may not be public. |
| `ERR_REQUIRE_ESM` | ESM-only dependency loaded from CJS; change the boundary or use dynamic `import()`. |
| `ERR_UNKNOWN_FILE_EXTENSION` | Loader/transpiler not applied in this runtime mode. |
| Works in test, fails in service | Test-runner alias/conditions, bundled output or a different cwd. |

Deno and Bun have their own resolution rules and conditions. Deno commonly uses URL/import-map and npm specifiers; Bun resolves packages with its own runtime behavior. Reproduce with the detected runtime's command and documentation; do not apply Node's `exports` rules as a universal answer.

## Working directory and environment

- Resolve files from a known module URL or configuration root, not from `process.cwd()`, unless the CLI contract explicitly defines cwd-relative paths.
- Read environment variables at the boundary, validate them, and fail fast with a clear message. Do not log secret values.
- Keep runtime globals (`process`, `Deno`, `Bun`) out of shared modules. Pass configuration explicitly.
- Remember that `fetch`, `AbortSignal`, timers and Web Streams exist in modern runtimes but may differ in details; feature-detect when portability is claimed.

## A practical verification recipe

1. Start a real server on an ephemeral port (`127.0.0.1:0`) or use a temporary directory.
2. Send a payload larger than the configured buffer; assert the limit rejects before completion and memory does not grow with the whole payload.
3. Abort the client mid-stream; assert the server stops reading/writing, the pipeline rejects with the expected reason, and no write occurs after cancellation.
4. Make the source error mid-stream; assert the destination is destroyed and the handler returns a controlled error.
5. Resolve the contested specifier with the deployed command and record the URL.
6. Close the server, pool and temporary resources; assert the test process exits without a forced timeout.

## Sources

- Node.js v26.14.0, *Stream* (checked 2026-12-07): https://nodejs.org/api/stream.html
- Node.js v26.14.0, *Modules: ECMAScript modules* (checked 2026-12-07): https://nodejs.org/api/esm.html
- Node.js v26.14.0, *Events* (checked 2026-12-07): https://nodejs.org/api/events.html
- WHATWG, *Streams Standard* (Living Standard, accessed 2026-12-07): https://streams.spec.whatwg.org/
- MDN, *AbortSignal* (last modified 2026-09-01): https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
- Deno documentation (accessed 2026-12-07): https://docs.deno.com/runtime/
- Bun documentation v1.4.5 (accessed 2026-12-07): https://bun.sh/docs
