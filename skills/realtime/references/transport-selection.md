# Transport selection

Use this when the question is *how* events reach the client, or whether they need to at all. Decide in this order: is push needed, what direction, what payload, what infrastructure, what failure behavior.

## 1. Is realtime warranted?

Estimate the freshness requirement before choosing a technology.

- **Minutes or more, last value is enough:** plain polling or cache revalidation. Cheapest to operate and scales with ordinary HTTP.
- **Seconds, server-initiated, small deltas:** push is usually justified.
- **Event-driven server work with no user waiting:** use a webhook or a queue, not a user-facing socket.
- **Large snapshots that change rarely:** poll the snapshot, push only an invalidation signal.

State the freshness target in the acceptance criteria. "Realtime" without a number is a preference, not a requirement.

## 2. Direction

| Need | Direction | Candidate |
|---|---|---|
| Server tells client about changes | Server → client | SSE, WebSocket, long-poll |
| Client sends commands or presence | Client → server | WebSocket, or ordinary HTTP POST |
| Both, low latency | Bidirectional | WebSocket |
| Peer-to-peer media or data | Peer | WebRTC data channel |

A one-way feed with occasional client actions is often best as **SSE for the feed plus a normal POST** for the actions. That keeps the stream simple and the writes under normal HTTP auth, validation and rate limiting.

## 3. WebSocket

Choose when you need bidirectional, low-latency, binary-capable, high-rate messaging, and the infrastructure can upgrade connections.

Costs to accept:

- you own framing, heartbeat, reconnect, backoff, auth revalidation, backpressure and fan-out;
- proxies must forward `Upgrade` and `Connection` explicitly;
- each connection consumes a file descriptor and memory on one process;
- browser clients cannot set custom handshake headers, which shapes the auth options.

If you only need server push, these costs buy you nothing.

## 4. Server-sent events

Choose when the stream is server → client, text-based, and you want HTTP semantics: automatic reconnect, `Last-Event-ID`, `retry`, and ordinary cookies and proxies.

Costs to accept:

- one-way only;
- a per-origin connection cap on HTTP/1.1 (commonly six in browsers);
- proxies and CDNs may buffer or time out the stream;
- binary needs an encoding (for example base64) that inflates size.

SSE is frequently the better default for feeds, notifications and progress. Reserve WebSocket for genuinely interactive, bidirectional traffic.

## 5. Long-poll and fallback

Long-poll holds a request until an event or timeout, then the client re-requests. Use it when proxies forbid streaming, when events are rare, or as a fallback. It costs a request per event batch and is sensitive to timeouts; set the server hold shorter than every intermediary timeout and return a heartbeat.

## 6. Hybrid and managed

- **Hybrid:** SSE for downstream, HTTP for upstream; or WebSocket with an HTTP fallback. Keep one authoritative event log so both transports deliver the same sequence.
- **Managed provider:** consider when presence, scale, delivery and multi-region are undifferentiated work. Check data residency, auth integration, export and exit cost first. A provider changes who operates the fan-out, not the consistency questions.

## 7. Decision record

Write down: freshness target, direction, payload type and size, expected connections and message rate, infrastructure constraints, the chosen transport, the rejected alternatives and why, and the reconnect/ordering story. That record is the handoff to `realtime-websockets`, `realtime-sse` or `realtime-synchronization`.
