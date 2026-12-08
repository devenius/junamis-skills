# Failure modes

Symptom-driven diagnostics for WebSocket systems.

## Handshake fails (400, 403, 404, 426 or hang)

- **Proxy strips headers:** `Upgrade`/`Connection` are hop-by-hop. Forward them explicitly.
- **HTTP/1.0 upstream:** the upgrade mechanism needs HTTP/1.1. Set the proxy's upstream version, or use RFC 8441 for HTTP/2.
- **Wrong path or routing rule:** the load balancer may route `/socket` to a service that has no upgrade handler.
- **Origin rejected:** the server's allowlist does not include the real origin (scheme, host, port).
- **Auth rejected:** cookie not sent (cross-site), ticket expired, or token invalid.
- **TLS mismatch:** `wss` to a plaintext origin or vice versa.

Check order: `curl -i` at the origin, then each hop, then the browser network tab.

## Connects, then drops after a fixed interval

Usually an idle timeout, not a crash. Enumerate `proxy_read_timeout`, load-balancer idle timeout, CDN timeout and any keepalive. Send a heartbeat below the shortest one. Raising the timeout without a heartbeat leaves dead connections open for hours.

## Reconnect loop / flapping

- No backoff, or backoff without jitter.
- The server rejects on every attempt (auth expired, capacity, wrong path); inspect the close code.
- A load balancer drains one node and clients immediately hit the next without delay.
- Duplicate event handlers open several sockets.

Fix: classify close codes, apply exponential backoff with full jitter, reset on stable connection, re-auth on `1008`, and guard against multiple sockets.

## Memory growth

- Unbounded send queue for slow consumers.
- Rooms never cleaned up when the last member leaves.
- Listeners or timers retained after close.
- Large messages buffered whole.

Inspect per-connection buffered bytes, room sizes and heap. Add bounds and teardown.

## Duplicate or lost messages

- At-least-once delivery without a dedupe key.
- Reconnect without a cursor, replaying from the start or skipping events.
- Fan-out across nodes without a sequence.
- Client applies a stale snapshot over a newer delta.

Fix: per-key sequence, idempotent apply, cursor resume, gap detection with snapshot fallback.

## Slow consumer degrades everyone

- Broadcast loop awaits each socket write.
- One room's slow client blocks the event loop.

Fix: per-connection queues, non-blocking enqueue, independent drop/disconnect policy, and a load test with slow readers.

## Security findings

- **CSWSH:** cookie-authenticated socket with no Origin check. Add an exact allowlist and SameSite cookies.
- **Authorization gap:** handshake-only checks, or subscribe allowed but pushed events unfiltered. Authorize per action and per event.
- **Token leakage:** JWT in the URL query string visible in logs and history. Move to a first message or short-lived ticket.
- **Injection:** unvalidated message content used in HTML, SQL or shell. Validate and encode.
- **Compression leak:** `permessage-deflate` combined with secrets and attacker input. Disable or isolate.
- **DoS:** no connection cap, message-size cap or rate limit.

## Deploy-time failures

- Clients reconnect all at once; use `1012` and backoff.
- Old and new protocol versions overlap; keep message schemas backward compatible or negotiate a version in the handshake/subprotocol.
- A node drains but clients are pinned by a sticky session; close sockets with `1001`/`1012` so they reconnect elsewhere.

## Reporting

State what was observed, what was inferred, and what could not be checked. A plausible cause is not a verified cause.
