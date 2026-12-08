# Scaling and backpressure

## Why a single node is not a design

With one process, a room is a map in memory. With two, a client on node A cannot see a publish on node B unless something carries it. Sticky sessions hide the problem until a node restarts or a room member is pinned elsewhere. Externalize the parts that must be shared before adding replicas.

## Backplane options

| Option | Strength | Watch out |
|---|---|---|
| Redis pub/sub | Simple, low latency, widely available | No persistence; a disconnected node misses messages |
| Redis Streams | Replay and consumer groups | More operational complexity |
| NATS / NATS JetStream | Lightweight, fast, optional persistence | Another system to run |
| Postgres `LISTEN/NOTIFY` | Reuses an existing database | Payload size and connection overhead |
| Kafka or another log | Durable, ordered per partition | Heavier; latency higher than pub/sub |
| Managed realtime service | Offloads connections and presence | Residency, auth, export and exit cost |

Design:

- Publish to a channel keyed by room or tenant.
- Each node subscribes to the rooms it serves; track local subscriptions so you can unsubscribe when the last local client leaves.
- Include a sequence or origin id so a node can ignore its own echo and detect gaps.
- Keep presence in a TTL store, not only in the backplane.
- Test with at least two nodes: publish on A, assert receipt on B.

## Backpressure

Backpressure is the discipline of refusing to buffer without bound. Every layer can queue: the kernel send buffer, the runtime's socket buffer, the application's per-connection queue, the per-room broadcast queue and the backplane.

Server-side controls:

- Bound the per-connection send queue (for example by bytes, not just messages).
- If the buffer is full, choose deliberately: coalesce to the latest state, drop and send a `resync`, or close with `1013`/`1008` and let the client reconnect.
- Never let one slow client block the broadcast loop for a room; snapshot the subscriber list and enqueue independently.
- Measure queue depth and drops per connection; alert on sustained depth.

Client-side controls:

- The browser `WebSocket` API exposes `bufferedAmount` but no automatic backpressure; poll it before sending and pause when it grows.
- `WebSocketStream` (WHATWG stream-based; experimental in Node's undici) offers readable/writable streams with real flow control where available.
- Render at a bounded rate; coalesce high-frequency updates on the client too.

## Load testing

A realistic scenario:

1. Open N connections against the real proxy and at least two app nodes.
2. Subscribe clients to a mix of large and small rooms.
3. Publish at the target rate, including a burst.
4. Hold a fraction of clients as slow readers.
5. Measure delivery lag (p50/p95/p99), memory, CPU, queue depth, drops and close-code histogram.
6. Kill a node mid-run; verify reconnect with backoff and no duplicate effect.

Record the environment, versions and numbers. Never quote a benchmark you did not run.

## Capacity notes

- Connections are cheap per unit and expensive in aggregate: file descriptors, TLS state, buffers and app objects.
- Fan-out cost is `events/s × subscribers`; a popular room can dwarf idle connections.
- Reconnect storms after a deploy can exceed steady-state load; provision for the herd.
- Raising OS file-descriptor limits is necessary but not sufficient; the backplane and the database behind it must scale too.
