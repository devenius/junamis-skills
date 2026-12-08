# Production readiness checklist

Load this when assessing whether an Express service is operationally ready. Mechanics live in `express-production`.

## Lifecycle

- Is there an `app`/`server` split so the HTTP server can be tested without listening?
- Is startup ordered: validate config, connect dependencies, listen, mark ready?
- Is shutdown ordered: fail readiness, stop accepting, drain, close dependencies, exit?
- Is there a hard deadline shorter than the platform grace period?
- Are keep-alive connections closed or tracked so `server.close()` can finish?
- Are exit codes correct (non-zero on failed startup, zero on clean drain)?

## Health probes

| Probe | Question | Must not |
|---|---|---|
| Liveness | Is the process running and not wedged? | Depend on a slow database or optional service |
| Readiness | Can it serve traffic now? | Return 200 before required dependencies are usable |
| Startup | Are initial dependencies loaded? | Expose versions, env or secrets |

## Configuration

- Environment validated at startup with a clear failure message.
- Required secrets come from the platform; there are no production defaults.
- Development conveniences (verbose errors, permissive CORS, in-memory stores) are not active in production.
- `NODE_ENV=production` is set explicitly by the platform.

## Logging and telemetry

- Structured logs to stdout/stderr, one event per line.
- Request/correlation ID generated at the edge and propagated.
- Redaction of `authorization`, `cookie`, `set-cookie` and sensitive body fields.
- Error objects serialized with type, message, stack server-side only, and the correlation ID.
- Volume controlled; no per-byte or full-payload logging by default.

## Scaling and state

- Replica count and process model known.
- Sessions, rate limits and caches are shared or the service is stateless.
- Connection pool sized per replica against the database limit.
- Event-loop lag, heap and GC observed.
- CPU-bound work offloaded to workers or another service.

## Evidence

Do not call the service ready because the checklist is familiar. Record which items were inspected, which were tested, and which were not. Capacity claims need a stated environment, payload, warmup and percentiles.
