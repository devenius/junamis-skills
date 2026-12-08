# Logging, health and observability

Load this when adding request logs, correlation, probes or error reporting.

## Structured logging

- One JSON object per line to stdout/stderr; let the platform ship it.
- Common fields: `time`, `level`, `msg`, `service`, `version`, `requestId`, `method`, `path` (not full query with secrets), `status`, `durationMs`, `userId` (opaque), `err.type`, `err.message`, `err.stack` (server logs only).
- Generate a request ID at the edge or accept a validated inbound one; return it in a response header and error envelope.
- Redact `authorization`, `cookie`, `set-cookie`, password fields and known PII. Redaction must remove, not partially mask, secrets.
- Do not log request/response bodies by default.
- Control volume: skip health-check noise or log it at debug; sample high-volume success logs; never log per byte.
- `console.log` to a terminal/file is synchronous; use a structured logger in production.

`morgan` is fine for simple access logs but produces text lines by default; a structured logger is usually better for correlation and redaction. Choose based on the project, not dogma.

## Error reporting

- Capture unexpected errors once, with context and the request ID.
- Avoid duplicate reporting from both the error middleware and the process handler.
- Link logs, metrics and traces by the same ID.
- Keep the client-facing envelope safe; the detail stays server-side (`express-security`).

## Health endpoints

| Endpoint | Purpose | Checks | Must not |
|---|---|---|---|
| `/livez` | Should the container be restarted? | Event loop responsive, process not wedged | Check the database or optional services |
| `/readyz` | Should traffic be routed here? | Required dependencies reachable, startup done | Do expensive work per probe |
| `/startupz` (optional) | Has initialization finished? | One-time dependency load | Block forever |

Guidance:

- Cache readiness for a few seconds; do not hammer the database on every probe.
- Use short timeouts and treat a timeout as not ready.
- Return minimal bodies (`{ "status": "ok" }`), not versions, environment or secrets.
- Readiness must flip to false at the start of shutdown.
- Authentication for probes should follow the platform's expectations.

## Metrics and traces

Use what the platform already collects: request rate, error rate, latency percentiles, event-loop lag, heap, GC, connection-pool saturation, dependency latency. Avoid adding a metrics stack just for one endpoint; coordinate with `observability-metrics` and `observability-tracing`.

## Verification

- Assert a request with an `Authorization` header produces no token in logs.
- Assert the correlation ID appears in the log line and the error response.
- Assert readiness fails before dependencies and passes after.
- Assert liveness stays 200 while an optional dependency is slow.
