# Protocol

The event-stream format is defined by the WHATWG HTML Standard, section "Server-sent events". It is deceptively simple; most bugs come from the resume and reconnect rules.

## Response

```
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache, no-transform
Connection: keep-alive
```

- The status must be `200` and the content type must be `text/event-stream`, otherwise the client fails the connection (no reconnect).
- `204 No Content` is the standard way to tell the client to **stop** reconnecting.
- `301`/`307` redirects are followed like normal HTTP.
- UTF-8 is required. A leading BOM is stripped.
- `no-transform` discourages proxies and CDNs from re-encoding the body.

## Format

```
: this is a comment (ignored)
event: order-updated
id: 1042
retry: 5000
data: {"orderId":"o_123","status":"paid"}
data: second line of the same event

```

Rules from the spec:

- Lines end with CRLF, LF or CR.
- A blank line dispatches the accumulated event.
- `field: value`; one leading space after the colon is stripped.
- No colon means the whole line is the field name with an empty value.
- `data` lines are appended with a trailing LF, which is removed before dispatch.
- `event` sets the event type; listeners use `addEventListener(type, ...)`; otherwise `message` fires.
- `id` sets the last event ID buffer unless it contains NUL. An empty `id` resets it.
- `retry` must be all ASCII digits, interpreted as milliseconds; otherwise ignored.
- Unknown fields are ignored.
- An event with no `data` line is not dispatched (but an `id` may still update state).

## Last-Event-ID and resume

On reconnect the browser sends:

```
Last-Event-ID: 1042
```

The value is the last event ID string, which can be any UTF-8 text without NUL, CR or LF. Server responsibilities:

1. Validate and bound the value; never use it directly in a query.
2. Map it to a server-side cursor and replay events after it.
3. If it is older than retention, send a snapshot (with a fresh ID) rather than a partial replay.
4. If an event has no ID, the last ID does not advance; a client that dies after it will resume from the previous ID and may duplicate. Give every resumable event an ID, or accept duplicates and dedupe on apply.

## Reconnection

- The browser reconnects automatically when the connection drops.
- Delay is the `retry` value, or an implementation-defined default (commonly around 3 seconds).
- The user agent may add extra backoff, especially after repeated failures; the spec allows it.
- There is no automatic exponential backoff guarantee you can rely on, so set `retry` deliberately and add server-side shed (`204` or an error event) if needed.
- `EventSource.close()` stops reconnection; a fatal error also stops it.

## Heartbeats

Send a comment line every 15–30 seconds:

```
: keep-alive

```

A comment resets idle timers at proxies and load balancers without dispatching an event. It costs a few bytes and prevents the classic 60-second disconnect.

## Client API notes

- `withCredentials: true` sends cookies for cross-origin requests; the server must respond with appropriate CORS headers and cannot use `*` for the origin.
- `EventSource` is available in Web Workers (Firefox had later worker support than others).
- `readyState` is `CONNECTING` (0), `OPEN` (1) or `CLOSED` (2).
- The client cannot set custom headers, which constrains auth to cookies, URL parameters or a server-side session.
- For header-based auth or POST bodies, a fetch-based streaming client is an alternative, but then you own reconnection and parsing.

## Server side

- Keep the response object open and flush after every event.
- Use the framework's streaming response; do not return a buffered string.
- Watch for write backpressure; await drain before writing more.
- Detect client disconnect (request/response close or abort signal) and cancel the producer.
- Do not hold a database transaction open for the life of the stream.
