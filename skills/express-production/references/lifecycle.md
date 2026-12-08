# Lifecycle: startup, shutdown, signals, deadlines

Load this when defining or repairing how an Express service starts and stops.

## Startup order

1. Load and validate configuration (fail fast, clear message).
2. Create the logger and telemetry.
3. Connect required dependencies with bounded timeouts (database, cache, broker).
4. Build the Express app and register routes/middleware.
5. `server = app.listen(port)`; handle the listen error (Express 5 passes it to the callback).
6. Mark readiness true only after steps 1–5 succeed.
7. Register signal handlers before the first request is served.

## Shutdown order

On `SIGTERM` (and `SIGINT` in development):

1. Set readiness to false so the load balancer stops sending traffic.
2. Stop accepting new connections (`server.close()`).
3. Drain in-flight requests; close idle keep-alive connections.
4. Close database, cache, broker and file handles.
5. Flush logs/telemetry.
6. Exit 0. On failure or deadline, exit non-zero.

## Reference shape

```js
let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  health.ready = false;
  const deadline = setTimeout(() => process.exit(1), 10_000);
  deadline.unref();
  server.close(async (err) => {
    try {
      await closeDependencies();
      clearTimeout(deadline);
      process.exit(err ? 1 : 0);
    } catch {
      process.exit(1);
    }
  });
  server.closeIdleConnections?.();
}
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
```

Notes:

- The deadline must be shorter than the platform's grace period.
- `server.close()` waits for existing connections; keep-alive sockets can block it, hence `closeIdleConnections` (available in modern Node majors) or socket tracking.
- Do not close dependencies before the in-flight requests finish.
- Do not call `process.exit()` immediately in the signal handler.
- Do not rely on `uncaughtException` to keep serving; log, then exit and let the supervisor restart.

## Port and process model

- Bind the port the platform provides; do not hardcode.
- One process per container unless the platform cannot replicate.
- If using `cluster`, each worker needs its own signal handling and the primary must forward.
- Ensure the container's PID 1 forwards signals (`--init`, `tini`, or an exec-form command).

## Exit codes

| Situation | Code |
|---|---|
| Clean drain | 0 |
| Startup/config failure | non-zero |
| Shutdown deadline exceeded | non-zero |
| Uncaught exception | non-zero after logging |

## Verification

Send a slow request, then `SIGTERM`, and assert: readiness fails first, the request completes, dependencies close after it, and the process exits within the deadline.
