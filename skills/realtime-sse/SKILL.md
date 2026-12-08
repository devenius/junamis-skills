---
name: realtime-sse
description: "Use when streaming one-way events from server to client over HTTP with text/event-stream: the EventSource wire format, id and retry fields, Last-Event-ID resume, automatic reconnection, proxy and CDN buffering, idle timeouts, per-origin connection limits, and server-side cleanup. Also covers when server-sent events are a better choice than WebSockets, and how to authenticate and authorize an SSE stream."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: realtime
  category: product-integrations
  kind: capability
---

# Server-sent events

## Purpose and activation

Deliver a reliable one-way event stream over ordinary HTTP. SSE's value is that the browser already implements reconnection, event IDs and resume; the hard parts are everything around that: proxies that buffer the stream, idle timeouts that kill it, connection limits that exhaust across tabs, servers that keep producing after the client is gone, and auth that outlives the connection.

Activate when:

- building or reviewing a `text/event-stream` endpoint;
- events arrive in bursts or only after the stream ends;
- `Last-Event-ID` is ignored, so reconnect duplicates or skips events;
- clients reconnect too aggressively or not at all;
- a server keeps work alive after the client disconnects;
- deciding between SSE and WebSocket;
- authenticating or authorizing a long-lived HTTP stream.

## When not to use

- **Bidirectional or binary messaging**: use `realtime-websockets`.
- **Shared state, presence, ordering, optimistic updates, offline**: use `realtime-synchronization`.
- **Broad transport or topology choice**: use `realtime`.
- **Designing the REST endpoints that surround the stream**: use `api-design` and `api-design-rest`.
- **Session, token or policy mechanics**: use `authentication` and `authentication-sessions`; enforce here.
- **Ingress, TLS, autoscaling**: use `devops` and `devops-deployment`.
- **A request/response endpoint that returns JSON**: use `backend-http-api`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runtime and framework | Server version, framework streaming API, client library or native `EventSource`. |
| Endpoint | Path, method, response headers, status codes, keep-alive, compression. |
| Event format | `data`, `event`, `id`, `retry`, comments; multiline handling; encoding. |
| Resume | Whether IDs are set, whether `Last-Event-ID` is honored, replay window or snapshot fallback. |
| Proxy path | CDN, load balancer, reverse proxy, HTTP version, buffering, gzip, idle timeout. |
| Connection limits | HTTP/1.1 vs HTTP/2, tabs per origin, shared stream strategy. |
| Auth | Cookie, bearer, query token, stream lifetime, logout handling, revalidation. |
| Cleanup | How disconnect is detected, what timers and subscriptions are released. |
| Production | Event rate, payload size, number of clients, replay retention, fan-out source. |
| Observability | Open streams, events sent, reconnect rate, last-event lag, error rate, drops. |
| Acceptance | Prompt flush, reconnect without gap or duplicate, cleanup proven, idle survival. |

## Workflow

1. **Confirm one-way.** If the client must send messages on the same channel, stop and use `realtime-websockets`. Client actions can stay ordinary HTTP requests.
2. **Set the response contract.** `200 OK`, `Content-Type: text/event-stream`, UTF-8, `Cache-Control: no-cache, no-transform`, and no compression that delays flushes. Any non-200 fails the connection; `204 No Content` tells the client to stop reconnecting.
3. **Define the event envelope.** `id` for every event that must be resumable, `event` for typed handlers, `data` for the payload, and a `retry` value only when you mean it.
4. **Design resume.** The browser sends `Last-Event-ID` on reconnect. Honor it: replay after that ID, or send a snapshot when the ID is too old. Never pretend to resume while restarting from zero.
5. **Control reconnection.** The browser reconnects automatically after `retry` milliseconds (default implementation-defined, commonly around 3s) and may add its own backoff. Do not also run an aggressive client retry loop.
6. **Fix the proxy path.** Disable buffering for this route (`X-Accel-Buffering: no` or an explicit setting), disable gzip/transform for the stream, and keep the idle timeout above the heartbeat. See [proxies and deployment](references/proxies-and-deployment.md).
7. **Handle connection limits.** Over HTTP/1.1 browsers cap concurrent connections per origin (commonly six); HTTP/2 multiplexes. Share one stream across tabs or use HTTP/2.
8. **Authenticate and authorize.** Cookies work naturally; a token in the URL leaks into logs. Revalidate the session and close on logout or expiry.
9. **Clean up.** Cancel the source when the client disconnects or the response is aborted; clear timers; unsubscribe; decrement presence.
10. **Verify.** Observe flush timing with `curl -N`, kill the stream, check `Last-Event-ID`, and prove cleanup.

### When SSE beats WebSockets

| Factor | SSE wins | WebSocket wins |
|---|---|---|
| Direction | Server → client only | Both directions |
| Payload | Text events | Binary or large frames |
| Infrastructure | Must pass plain HTTP proxies and CDNs | Upgrade is supported end to end |
| Reconnect | Built into the browser | You implement it |
| Resume | `Last-Event-ID` is standard | You define a cursor |
| Auth | Ordinary cookies and HTTP middleware | Header limits force workarounds |
| Multiplexing | HTTP/2 shares one connection | One socket per connection |
| Client complexity | Very low | Framing, heartbeat, backoff, queue |
| Latency needs | Seconds are fine | Sub-second round trips |

Choose SSE when the feed is one-way, textual, and you value HTTP semantics and a simple client. Choose WebSocket when you need client messages on the same channel, binary data, or very low latency in both directions. A frequent hybrid is SSE downstream and ordinary HTTP requests upstream.

## Correctness, security and operations

- **Wire format is exact.** Fields are `field: value` lines ending with a blank line to dispatch. A line starting with `:` is a comment and is the standard keep-alive. Multiple `data:` lines concatenate with `\n`. An `id` with an empty value resets the last event ID. A `retry` that is not all ASCII digits is ignored.
- **Last-Event-ID is the resume contract.** It is sent as a request header on reconnect and can contain any UTF-8 string without NUL, CR or LF. Treat it as untrusted input: validate and map it to a server-side cursor.
- **One-way by design.** Do not model client commands as an event in the same stream; use POST/PUT with normal validation, auth and idempotency.
- **Auth.** Cookies plus `withCredentials` where cross-origin; exact Origin checks; short-lived tokens if headers are needed. Revalidate and terminate on logout.
- **Backpressure.** A slow client fills server buffers. Use the runtime's write-drain signal, bound per-client queues, and drop or disconnect slow consumers. Do not buffer the whole stream in memory.
- **Retention.** A replay buffer is bounded. Say what happens when a client is gone longer than retention: snapshot, error, or forced full reload.
- **Compression.** gzip can hold bytes until a block fills; disable it or verify flushing. `no-transform` discourages proxies from re-encoding.
- **Version-dependent.** Connection limits, default retry and HTTP/2 stream limits are browser- and version-specific.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Events arrive in a burst | Open the stream directly and through each hop; compare timing | Disable buffering, gzip and transforms; flush after each event |
| Dies at ~60s idle | Last event timestamp vs proxy timeout | Heartbeat comment below the timeout; raise timeout for the route |
| Reconnect duplicates | No `id`, or `Last-Event-ID` ignored | Emit IDs, honor the header, dedupe on apply |
| Reconnect skips events | Resume from the wrong cursor or a truncated buffer | Detect gap, fall back to a snapshot |
| Too many connections | Tabs exhaust the per-origin cap | HTTP/2, one shared stream, or another transport |
| Server work continues after disconnect | Timers and subscriptions alive with no client | Listen for abort/close, cancel, clear, unsubscribe |
| Retry storm | Clients reconnect immediately en masse | Use `retry`, add jitter, return `204` to stop when appropriate |
| Memory growth | Unbounded per-client queue | Bound, drop, or disconnect slow consumers |

Deeper diagnostics are in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
node --version
# observe raw wire format and flush timing
curl -N -H "Accept: text/event-stream" https://app.example.com/events
# simulate resume
curl -N -H "Last-Event-ID: 42" https://app.example.com/events
```

Task-specific evidence:

- a timestamped capture showing events flush promptly, not at stream end;
- a reconnect test: drop the connection, confirm `Last-Event-ID` is sent and the stream resumes without gap or duplicate;
- a `204` test confirming the client stops reconnecting;
- an idle test longer than every proxy timeout;
- an HTTP/1.1 vs HTTP/2 connection-limit check;
- a cleanup test: after disconnect, no timers fire and no subscription remains;
- an auth test: after logout, the stream closes and stops delivering.

Complete when the response headers are correct, IDs and resume are honored, reconnection is intentional, the proxy path is proven non-buffering, connection limits are addressed, auth and cleanup are verified, and every claim is backed by a run check or labeled unrun.

## Related first-party skills

- `realtime` — family entry for transport and topology.
- `realtime-websockets` — when the channel becomes bidirectional or binary.
- `realtime-synchronization` — ordering, presence, resumable state, multi-device merge.
- `api-design`, `api-design-rest` — the HTTP endpoints around the stream.
- `authentication`, `authentication-sessions` — stream auth and lifetime.
- `devops-deployment`, `backend-resilience` — proxies, timeouts, connection budgets.
- `observability-metrics`, `testing-integration` — stream telemetry and integration tests.

## External recommendations

None. No verified entry in `catalog/external-skills.yaml` applies to server-sent events. Use the WHATWG standard and the sources below.

## Sources

- WHATWG, *HTML Standard — Server-sent events*, Living Standard, last updated 2026-12-08. https://html.spec.whatwg.org/multipage/server-sent-events.html — accessed 2026-12-08.
- MDN, *EventSource* and *Using server-sent events*. https://developer.mozilla.org/en-US/docs/Web/API/EventSource and https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events — accessed 2026-12-08.
- caniuse, *Server-sent events*. https://caniuse.com/eventsource — accessed 2026-12-08.
- nginx, *ngx_http_proxy_module*. https://nginx.org/en/docs/http/ngx_http_proxy_module.html — accessed 2026-12-08.
- OWASP, *WebSocket Security Cheat Sheet* (auth and origin principles that also apply to streams). https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Protocol](references/protocol.md) | Implementing or debugging the event-stream format, IDs, retry, resume or heartbeats |
| [Proxies and deployment](references/proxies-and-deployment.md) | Buffering, timeouts, compression, connection limits, HTTP/2 or CDN behavior |
| [Failure modes](references/failure-modes.md) | A stream is late, dying, duplicating, leaking or exhausting connections |
| [Sources](references/sources.md) | Checking the exact spec section, browser data or date behind a claim |
