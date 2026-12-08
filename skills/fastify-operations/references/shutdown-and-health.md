# Shutdown and health

## When to load this reference

Load when implementing `SIGTERM` handling, diagnosing a process that hangs or drops requests during deploys, designing liveness and readiness probes, or deciding when a dependency failure should remove an instance from traffic.

## Startup order

Use one order and keep it visible in the entry point:

1. Load configuration from the environment and validate it. Fail fast on a missing required value.
2. Create the Fastify instance with logger, limits and trust settings.
3. Register infrastructure plugins: database, cache, queue, telemetry.
4. Register routes and hooks.
5. Await `fastify.ready()` when the process must know all plugins loaded before listening.
6. Start listening. `listen()` itself waits for `ready()`, but a health server started separately does not inherit that guarantee.
7. Mark the instance ready only after the required dependencies are usable.

A readiness route mounted before step 5 can answer 200 while routes or pools are still missing.

## Shutdown sequence

Fastify 5 documents this order for `fastify.close()`:

1. Flag the server as closing. New requests receive `503` with `Connection: close` when `return503OnClosing` is `true` (the default).
2. Run `preClose` hooks while in-flight requests are still being processed.
3. Drain connections according to `forceCloseConnections`: `"idle"` closes idle keep-alive connections and lets in-flight requests continue; `true` destroys persistent connections immediately; `false` leaves them until they time out.
4. Stop accepting new TCP connections and wait for in-flight requests.
5. Run `onClose` hooks. Child-plugin hooks run before parent hooks.
6. Resolve the `close()` promise or callback.

Implications:

- `onClose` is safe for database pools and queue clients because no new request will arrive.
- `preClose` is for server-attached state that would otherwise prevent `server.close()`: WebSockets, SSE streams, long-lived upgrade connections.
- `forceCloseConnections: true` does not inspect whether a request completed. Reserve it for a hard deadline.
- Do not close shared resources in a signal handler before `close()`; in-flight requests may still need them.

## Signal handler

A robust shape:

```js
let shuttingDown = false

async function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  app.log.info({ signal }, 'shutdown started')

  const deadline = setTimeout(() => {
    app.log.fatal('shutdown deadline exceeded')
    process.exit(1)
  }, Number(process.env.SHUTDOWN_TIMEOUT_MS ?? 10000))
  deadline.unref()

  try {
    await app.close()
    clearTimeout(deadline)
    app.log.info('shutdown complete')
    process.exit(0)
  } catch (err) {
    app.log.fatal({ err }, 'shutdown failed')
    process.exit(1)
  }
}

process.once('SIGTERM', () => shutdown('SIGTERM'))
process.once('SIGINT', () => shutdown('SIGINT'))
```

Adapt the deadline to the platform. A timeout longer than the orchestrator's grace period means `SIGKILL` before cleanup; a timeout much shorter than the grace period wastes available drain time.

## Readiness versus liveness

| Probe | Question | Checks | Must not |
|---|---|---|---|
| Liveness | Is the process able to make progress? | Event loop responsiveness, a trivial handler | Depend on a remote service or restart the fleet during a dependency blip |
| Readiness | Should traffic be routed here? | `ready()` completed, required pools/clients usable | Report ready before startup or after shutdown begins |
| Startup (if supported) | Has initialization finished? | Migrations, cache warmup, first connection | Replace readiness for steady-state dependency checks |

Rules:

- A readiness check should fail during shutdown before the process stops accepting connections if the load balancer needs that signal. Otherwise rely on connection refusal and 503.
- Bound every dependency check with a short timeout. Cache the result for a few seconds so a probe storm does not amplify load.
- Distinguish required from optional dependencies. A search service outage may degrade search without making checkout unready.
- Do not run a write or a migration from a probe.
- Do not expose versions, environment names, internal hostnames or connection strings in the response body.

## Kubernetes and container notes

- `terminationGracePeriodSeconds` must exceed the application drain deadline plus a margin.
- A `preStop` sleep is not a substitute for a readiness gate, but a short delay can help a load balancer observe the endpoint removal before `SIGTERM` arrives.
- Use exec form (`CMD ["node", "server.js"]`) so the process receives signals. A shell wrapper may not forward them.
- Run as a non-root user where the runtime allows it.
- One process per container is the simplest signal and memory model. If using `cluster`, each worker needs its own close path and the parent must wait for all workers.
- CPU limits can starve the event loop; latency spikes may be scheduling, not application code.

## Common defects

| Defect | Evidence | Fix |
|---|---|---|
| `process.exit()` immediately after `close()` without awaiting | Requests dropped during deploy | Await the promise, then exit |
| `close()` called but not awaited | Process stays alive or exits before hooks finish | Return/await the promise |
| Pool closed in the signal handler | In-flight query failures | Move closure to `onClose` |
| WebSocket not closed | `server.close()` callback never fires | Track and close in `preClose` |
| Readiness always 200 | Traffic reaches a booting instance | Gate on `ready()` and dependency state |
| Liveness checks the database | Fleet-wide restarts during a database incident | Keep liveness local |
| Probe does a full query | Probe load worsens the incident | Cheapen and cache the check |
| Deadline longer than grace period | `SIGKILL` during cleanup | Align the two numbers |
| Shell entrypoint | No signal received | Exec form or an init that forwards signals |
| Health body lists versions and hosts | Information disclosure | Return a minimal status |

## Verification

- Start the service, send sustained traffic, send `SIGTERM`, and record: when 503s begin, when in-flight requests complete, when `onClose` runs, and when the process exits.
- Repeat with a WebSocket or SSE connection open if the service supports one.
- Kill a dependency during startup and confirm readiness stays false without a crash loop.
- Kill a dependency after startup and confirm the chosen readiness policy.
- Check the container receives the signal with the real entrypoint, not only with `node server.js` locally.
- Record the platform grace period and the application deadline side by side.

A successful local `Ctrl+C` is not proof that the deployed container drains correctly.

## Sources

- Fastify, *Factory*: `close`, `return503OnClosing`, `forceCloseConnections`, `pluginTimeout`, `handlerTimeout`, https://fastify.dev/docs/latest/Reference/Server/ — accessed 2026-12-08.
- Fastify, *Hooks*: `onReady`, `preClose`, `onClose`, https://fastify.dev/docs/latest/Reference/Hooks/ — accessed 2026-12-08.
- Node.js, *Process*: signal events and exit codes, https://nodejs.org/api/process.html — accessed 2026-12-08.
- Node.js, *HTTP*: `server.close`, `closeIdleConnections`, timeouts, https://nodejs.org/api/http.html — accessed 2026-12-08.
