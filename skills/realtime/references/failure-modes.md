# Failure modes

Cross-layer failures for realtime features. Each entry names a symptom, a likely cause, a detection signal and a recovery.

## "It works locally but not in production"

- **Cause:** one replica held all rooms; a load balancer now spreads connections; sticky sessions were assumed but not configured.
- **Detect:** open two server instances and publish on one, subscribe on the other.
- **Recover:** add a backplane or broker; make presence and rooms external; test with at least two instances in CI or staging.

## "Updates stop after a minute or two"

- **Cause:** a proxy, load balancer or CDN closed an idle connection. Reverse proxies commonly default to a 60-second read timeout between reads.
- **Detect:** timestamp the last received frame; compare to the shortest idle timeout in the path.
- **Recover:** send a heartbeat (WebSocket ping/pong or an SSE comment) well below the timeout, raise the timeout only for that route, and reconnect with backoff.

## "Events arrive all at once, late"

- **Cause:** proxy or CDN buffering, or compression holding the stream until a block fills.
- **Detect:** `curl -N` directly against the origin, then through each hop; compare flush timing.
- **Recover:** disable buffering for the stream (`X-Accel-Buffering: no` or an explicit proxy setting), disable gzip/transform for the stream, and flush after each event.

## "Logged-out users still get data"

- **Cause:** auth checked only at handshake; connections outlive sessions.
- **Detect:** log out in one tab while a socket is open; observe events.
- **Recover:** revalidate the session periodically and on privileged actions; close connections on logout, password change or role change; map sessions to connections.

## "Duplicate or out-of-order messages"

- **Cause:** at-least-once delivery, reconnect replay, or fan-out across nodes without a sequence.
- **Detect:** inject duplicate and delayed deliveries; compare client state to server state.
- **Recover:** per-key sequence numbers, idempotent apply with a dedupe key, a cursor for resume, and gap detection.

## "Memory climbs until the process dies"

- **Cause:** unbounded per-connection send queues with slow consumers.
- **Detect:** track queue depth and heap per connection under a deliberately slow client.
- **Recover:** bound the queue; coalesce, drop with a resync signal, or disconnect; add a load test with slow readers.

## "Reconnect storm after deploy"

- **Cause:** all clients reconnect at once with no jitter.
- **Detect:** connection count and CPU spike immediately after a restart.
- **Recover:** exponential backoff with full jitter and a cap; stagger deploys; shed load with a close code that means "try later".

## "Presence shows ghosts"

- **Cause:** entries removed only on clean close; crashes leave them forever.
- **Detect:** kill the process without a close frame; watch the entry.
- **Recover:** TTL plus heartbeat; clear on expiry; debounce flapping.

## "One tenant sees another tenant's event"

- **Cause:** room key omits the tenant, or broadcast ignores authorization.
- **Detect:** connect as tenant A and B; attempt to subscribe to A's room as B.
- **Recover:** authorize at subscribe and at push; scope room keys by tenant; add a regression test.

## Reporting

When a failure cannot be reproduced or the environment is unavailable, say so explicitly: what was tried, what was observed, what remains unknown, and the next check. Do not present a plausible cause as verified.
