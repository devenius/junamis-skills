# Operations and testing

## When to load this reference

Load when configuring logging, body and connection limits, health and readiness, signal handling, or when writing route tests with `inject` and deciding what needs a real socket.

## Application and server split

Fastify's testing guide separates construction from listening:

```js
// app.js
function build(opts = {}) {
  const app = Fastify(opts)
  app.get('/health', async () => ({ status: 'ok' }))
  return app
}
module.exports = build

// server.js
const build = require('./app')
const app = build({ logger: true })
app.listen({ port: 3000, host: '0.0.0.0' }).catch((err) => {
  app.log.error(err)
  process.exit(1)
})
```

Tests import `build` and never bind a port. Production imports the same module and adds the listener. One composition path means tests exercise the real plugin graph.

## `inject` testing

`fastify.inject()` uses light-my-request to feed a fake request through the real lifecycle. It waits for plugins to boot, so it is the default choice for route tests.

```js
const { test } = require('node:test')

test('rejects an invalid body', async (t) => {
  const app = build()
  t.after(() => app.close())

  const res = await app.inject({
    method: 'POST',
    url: '/items',
    payload: { name: '' }
  })

  t.assert.strictEqual(res.statusCode, 400)
})
```

Rules:

- Always `await app.close()` (or `t.after`) so pools and plugins clean up.
- Assert status, content type and a small part of the body; avoid brittle whole-object snapshots.
- Add one schema-negative test per changed contract.
- Test scope isolation by asserting a sibling cannot see a scoped decorator.
- Use `inject` for hooks, validation, serialization and error handlers.
- Use a real server (`listen()` plus `fetch`/undici) only for socket-level behavior: keep-alive, streaming, aborts, TLS, HTTP/2.
- Do not start the server in a test that only needs routing; it adds ports, timing and flake.

## Logging

- Logging is disabled by default. Enable it with `logger: true` or a Pino options object; if disabled, it cannot be enabled at runtime.
- Use JSON in production and `pino-pretty` only in development (a dev dependency).
- Redact at minimum `req.headers.authorization` and cookies; add body fields that carry personal data.
- Custom serializers must not throw; a throwing serializer can terminate the process.
- The request body is not available when the request serializer runs; log it from `preHandler` if needed.
- `requestIdHeader` lets callers set `reqId` with no validation; enable only behind a trusted proxy or with a custom `genReqId`.
- Do not log response headers wholesale; they can contain authentication material.

## Limits and timeouts

| Option | Documented default | Set when |
|---|---|---|
| `bodyLimit` | 1048576 bytes (1 MiB) | Payloads are larger or should be smaller |
| `connectionTimeout` | `0` (no timeout) | Slow or idle sockets must be reaped |
| `requestTimeout` | `0` (no limit) | Receiving the request must be bounded |
| `keepAliveTimeout` | 72000 ms | Proxy idle timeout differs |
| `handlerTimeout` | `0` (no timeout) | Route processing must be bounded |
| `pluginTimeout` | 10000 ms | Startup has a known budget |
| `maxParamLength` | 100 | Long identifiers are legitimate |

`handlerTimeout` is cooperative: Fastify sends a 503 and aborts `request.signal`, but handler work continues unless the handler observes the signal. Pass `request.signal` to `fetch`, database drivers and stream pipelines.

## Health and readiness

- Liveness: process responds, no dependency calls.
- Readiness: required dependencies reachable and startup complete.
- Keep both cheap and outside authentication.
- Do not log health probes at info level by default; disable request logging for them or use a lower level.
- Return a stable body; do not expose versions or connection strings.

## Graceful shutdown

1. On `SIGTERM`, set a shutting-down flag and stop accepting new work.
2. Await in-flight requests; Fastify's `close()` stops listening and drains.
3. `preClose` handles state that blocks `server.close()` (WebSockets, SSE).
4. `onClose` hooks release pools and clients. Child hooks run before parent hooks.
5. Exit `0`. Force a non-zero exit only after the deadline.

`return503OnClosing` defaults to true, so requests arriving after `close()` receive 503 with `Connection: close`. That helps load balancers stop routing. Do not set it false unless the platform needs requests during drain.

`forceCloseConnections` defaults to `"idle"` where supported; it destroys idle sockets, not active requests. Understand the difference before using it to make shutdown faster.

## Production checklist

- [ ] Fastify and plugin majors are pinned and compatible.
- [ ] Logger enabled with redaction; request IDs from a trusted source.
- [ ] Body, request and handler timeouts set.
- [ ] Response schemas on public routes.
- [ ] Error shape normalized; validation detail reviewed.
- [ ] Health and readiness separated and cheap.
- [ ] `SIGTERM` handled and `fastify.close()` awaited.
- [ ] `onClose` releases pools, clients and timers.
- [ ] Container listens on `0.0.0.0` when required.
- [ ] Replicas and pool sizes fit the database budget.
- [ ] Benchmarks state hardware, payload, warmup and run count.

## Sources

- Fastify 5.12.8, *Testing* (accessed 2026-12-08): https://fastify.dev/docs/latest/Guides/Testing/
- Fastify 5.12.8, *Logging* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Logging/
- Fastify 5.12.8, *Server* (limits, timeouts, `close`, `return503OnClosing`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Server/
- Fastify 5.12.8, *Hooks* (`onClose`, `preClose`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Hooks/
- Node.js 26.14.0, *Process* (signals and exit codes; accessed 2026-12-08): https://nodejs.org/api/process.html

Checked 2026-12-08. Defaults and option names are version-specific; verify the installed Fastify major.
