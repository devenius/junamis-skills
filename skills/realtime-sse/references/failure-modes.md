# Failure modes

## Events arrive in one batch

- **Cause:** proxy or CDN buffering; gzip holding the stream; application not flushing.
- **Detect:** `curl -N` at the origin (does it flush?), then each hop. Log the time each event is written and received.
- **Recover:** `proxy_buffering off` or `X-Accel-Buffering: no`, disable compression/transform, flush after each event, avoid buffering the whole response in the framework.

## Stream dies after about a minute

- **Cause:** idle read timeout at nginx, a load balancer or a CDN.
- **Detect:** note the exact silence duration before the drop; compare with each hop's configured timeout.
- **Recover:** send a comment heartbeat below the shortest timeout; raise the timeout only for this route.

## Reconnect duplicates events

- **Cause:** no `id` on events, or the server ignores `Last-Event-ID` and restarts from the beginning or from "now".
- **Detect:** capture `Last-Event-ID` on the reconnect request; log the replay range.
- **Recover:** emit IDs, honor the header, apply idempotently, and dedupe by ID on the client.

## Reconnect skips events

- **Cause:** retention shorter than the gap, or the cursor advances before the event is applied.
- **Detect:** sequence gap; client state older than server state.
- **Recover:** snapshot fallback when the cursor is too old; advance the cursor only after apply.

## Reconnect storm

- **Cause:** tiny or absent `retry`, no server-side shed, mass disconnect after a deploy.
- **Detect:** reconnect rate and CPU spike after a restart.
- **Recover:** a sane `retry` value, jitter where you control the client, `204` for clients that should stop, and capacity for the herd.

## Stops reconnecting unexpectedly

- **Cause:** a non-200 response, wrong content type, `204`, or `close()` called.
- **Detect:** inspect the response status and headers on the failed attempt.
- **Recover:** return `200` with the right type for retryable states; use `204` deliberately.

## Too many connections / other tabs broken

- **Cause:** HTTP/1.1 per-origin cap consumed by streams.
- **Detect:** count `EventSource` instances per origin; test with many tabs.
- **Recover:** HTTP/2, one shared stream, or another transport.

## Server memory grows

- **Cause:** unbounded per-client queue; producer faster than the client; the response buffer retains everything.
- **Detect:** per-connection buffered bytes, heap, and write-drain wait time.
- **Recover:** honor drain, bound queues, drop or disconnect slow clients, and avoid retaining the full history in memory.

## Work continues after the client leaves

- **Cause:** the producer is not tied to the request's abort/close signal.
- **Detect:** close the client; watch CPU, timers and subscription counts.
- **Recover:** listen for abort/close, cancel the source, clear intervals, unsubscribe, decrement presence.

## Data leak across users or tenants

- **Cause:** the stream is not scoped to the authenticated identity, or a shared broadcast ignores authorization.
- **Detect:** connect as two users; cross-subscribe.
- **Recover:** derive the scope from the session, authorize per event, and add a regression test.

## Events contain secrets or tokens

- **Cause:** echoing request headers or debug objects into `data`.
- **Detect:** scan emitted payloads.
- **Recover:** allowlist fields, redact at the emitter, and never put credentials in the URL.

## Reporting

When a hop or environment is unavailable, report exactly what was tested, what was skipped and what remains unverified. Do not attribute a symptom to a cause that was not observed.
