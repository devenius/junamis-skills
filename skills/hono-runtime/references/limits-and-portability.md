# Limits, background work and portability

## When to load this reference

Load when reasoning about platform resource limits, `waitUntil`, queues, streaming, cold starts, or when planning a move between runtimes.

## Limits are platform facts

Every serverless and edge platform bounds requests: CPU time, wall-clock time, memory, request and response body size, number of subrequests, open connections, stream duration and concurrent invocations. The values depend on the platform, plan and configuration, and they change. Read the current platform documentation for the deployment.

Consequences for code:

- Keep the request path short; move heavy work off it.
- Bound request bodies with `bodyLimit` (and remember the server's own limit may be lower).
- Bound database result sets and array inputs.
- Avoid loading large modules or doing expensive top-level initialization.
- Expect a platform 413/429/5xx that never reaches Hono; `onError` cannot handle a request the server rejected.
- Do not quote a limit number in a review unless it came from the platform's current docs.

## waitUntil

On Cloudflare Workers, `c.executionCtx.waitUntil(promise)` keeps a promise alive after the response. It is:

- best-effort: the isolate can be reclaimed;
- not retried;
- not observable by the client;
- unsuitable for work that must happen.

```ts
app.post('/events', async (c) => {
  const event = await c.req.json()
  c.executionCtx.waitUntil(analytics.write(event)) // may be lost
  return c.json({ ok: true }, 202)
})
```

If the work must run, enqueue it and process it in a queue consumer or scheduled handler. That is the durable path, with retries and backpressure.

## Queues and scheduled handlers

- Producer bindings enqueue messages; consumers run outside the request.
- Idempotency is required: delivery can repeat.
- Bound retries and dead-letter handling.
- A cron/`scheduled` handler is for periodic work, not per-request work.
- Coordinate with `message-queues` (planned) for design.

## Streaming

- `stream()`/`streamText()` from `hono/streaming`, or a raw `ReadableStream`.
- Benefits: memory and time-to-first-byte.
- Costs: you cannot change the status after the first chunk; errors must be handled inside the stream.
- Handle abort: listen to `c.req.raw.signal`, stop writing, release resources.
- Respect backpressure by awaiting writes.
- Proxies and CDNs may buffer; SSE needs buffering disabled and correct headers.

## Cold starts

Startup time is dominated by bundle size, top-level imports, native modules and initialization. Reduce dependencies on the request path, lazy-load rarely used modules, and avoid opening connections at module scope unless the runtime supports reuse. Do not claim a cold-start number without measuring in the target runtime.

## Portability plan

1. **Inventory hazards.**
   - Node-only imports (`fs`, `path`, `buffer`, `http`, native addons).
   - Platform bindings and globals.
   - Global mutable state.
   - Packages without edge-compatible exports.
   - Runtime-specific middleware or adapters.
2. **Classify.**
   - Portable: Web APIs only.
   - Adaptable: replace a library or abstract an interface.
   - Coupled: keep it, document it, isolate it.
3. **Isolate.** Put runtime-specific code behind one module that implements a small interface.
4. **Test.** Run the second adapter locally with its own config and bindings. Exercise one success, one failure and one binding path.
5. **State.** "Tested on <adapter A> and <adapter B>" or "designed for portability; only <adapter A> tested".

## Anti-patterns

- Migrating runtimes to fix a routing bug.
- Copying binding names between platforms.
- Using `waitUntil` for durable work.
- Claiming portability after only changing the adapter import.
- Treating local emulation as production evidence.
- Ignoring the server's body limit because Hono's is larger.
