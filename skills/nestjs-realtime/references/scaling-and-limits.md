# Scaling, backpressure and connection limits

## When to load this reference

Load when a gateway works on one process but fails with replicas, when presence or fan-out must be shared, when a slow client threatens memory, or when heartbeat, connection caps, deploy draining and socket telemetry need concrete rules. Broker capacity and durable delivery belong to `nestjs-workers` and queue skills.

## Scaling model

| Layer | Single instance | Multiple instances |
|---|---|---|
| Connection state | In-process map is fine | Each instance owns its own sockets; never assume a global map |
| Fan-out | `server.emit`/`to(room)` loops locally | Shared pub/sub adapter forwards to other instances |
| Session continuity | Not applicable | Sticky sessions for Socket.IO polling, or WebSocket-only |

A shared adapter solves broadcast forwarding, not session affinity and not presence storage. Design each separately.

## Shared fan-out

| Option | Mechanism | Strengths | Limits |
|---|---|---|---|
| Socket.IO Redis adapter | Redis Pub/Sub; every multi-client packet is published | Official, simple, works with an `IoAdapter` subclass | Two Redis clients; sticky sessions still required for polling; no durability |
| Other official adapters | Redis Streams, MongoDB, Postgres, cluster, cloud pub/sub | Fit existing infrastructure | Feature support varies; confirm the compatibility table |
| Application pub/sub for `ws` | Your client publishes; each instance fans out locally | Works without Socket.IO | You own message format, reconnect, dedupe and security |

Affinity without a shared adapter does not deliver to sockets on other instances and is insufficient for rooms.

Redis adapter rules:

- Use a dedicated database, key prefix and credentials with minimum permissions; isolate it from unrelated applications.
- Pub/Sub messages are not signed, encrypted or authenticated by the adapter. Anyone who can publish can inject packets; require a trusted network, TLS and ACLs.
- The adapter stores no keys; it is a forwarding layer, not the presence store.
- If Redis is unreachable, packets reach only clients on the current server. Decide whether that is acceptable degraded behavior or a readiness failure.
- Version compatibility is explicit: adapter 7.x requires Socket.IO 4.3.1 or later. Read the installed table before upgrading either side.

## Presence design

| Decision | Recommended default | Rationale |
|---|---|---|
| Key | `presence:<tenant>:<principal>` with a set of connection IDs | Multi-device support without duplicate users |
| TTL | At least two heartbeat intervals | A missed heartbeat should not immediately erase presence |
| Cleanup | Remove the connection ID on disconnect, expire stale IDs | A crashed process cannot clean up |

Presence writes are on the hot path of connection churn; batch or debounce where possible.

## Backpressure and resource limits

| Limit | Where set | Effect | Starting point |
|---|---|---|---|
| Inbound message size | `maxPayload` (`WsAdapter`) or `maxHttpBufferSize` (Socket.IO) | Rejects oversized frames | Smallest value the contract needs |
| Outbound buffer | `maxSendBufferSize` (`WsAdapter`) | Disconnects a client that does not read | 1–8 MiB for JSON events; measure |
| Concurrent messages | `maxConcurrentMessages` | Bounds handler parallelism per client | 10–100, not the 1000 default, for expensive handlers |
| Waiting messages | `maxWaitingMessages` (`IoAdapter`) | Disconnects a client that floods one event | Align with rate limit and memory budget |
| Per-socket rate | Application token bucket | Rejects abuse before work | Derived from product behavior |
| Connections per instance | Counter plus readiness | Protects memory and file descriptors | Load-test to a ceiling, then add margin |
| Connections per principal | Check at connect | Limits multi-tab abuse | Product-specific; document it |

Rules:

- A slow consumer must be disconnected, not queued forever. Test that one slow client cannot degrade others.
- Never buffer unbounded application sends in front of the adapter; if you add a queue, bound it and define drop or disconnect behavior.
- Expensive handlers need concurrency limits and timeouts. A gateway shares the event loop with HTTP; one synchronous task stalls every connection.
- A 1 MB payload to 10,000 sockets is 10 GB of egress; measure bytes and subscribers, and rate-limit joins as well as messages.

## Heartbeat and idle timeouts

| Control | Default / guidance | Failure if wrong |
|---|---|---|
| Socket.IO `pingInterval` | 25 s | Too low adds load; too high delays detection |
| Socket.IO `pingTimeout` | 20 s | Lower causes reconnect storms; higher delays ghost cleanup |
| Proxy idle/read timeout | Greater than `pingInterval + pingTimeout` (60 s is common) | Proxy closes healthy connections |
| Client reconnect | Exponential backoff with jitter and a cap | Synchronized reconnect storms after deploy |

Do not set a heartbeat so aggressive that a debugger pause or event-loop stall kills healthy clients. Record the disconnect reason (`ping timeout`, transport close, server namespace disconnect).

## Shutdown and rolling deploy

1. Fail readiness so the load balancer stops sending new connections.
2. Stop accepting upgrades; return `503` where the adapter supports it and notify clients with a going-away reason.
3. Let in-flight handlers finish within a deadline; reject new messages or stop reading.
4. Close sockets, then shared adapter clients and Redis connections.
5. Exit after adapter and application resources are released.

`WsAdapter` supports `gracefulShutdown` with a `gracePeriod` (default 10000 ms): new connections get `503`, new messages stop, handled replies are sent and clients close with `1001`. Socket.IO shutdown depends on the adapter and server version; implement an explicit drain in `beforeApplicationShutdown` and verify it. Lifecycle order is `onModuleDestroy` → `beforeApplicationShutdown` → server close → `onApplicationShutdown`, so release a database pool in `onApplicationShutdown`, not earlier.

Deployment checks:

- Termination grace must exceed the drain deadline plus shutdown overhead; keep capacity for the reconnect wave.
- Clients re-authenticate and rejoin rooms after reconnect; never carry rooms across a new socket.

## Observability

| Signal | Why | Alert threshold |
|---|---|---|
| Current connections and connection rate | Capacity and churn | Sustained fraction of tested ceiling |
| Auth failures and join denials | Attack or broken deploy | Sudden or sustained spike |
| Broadcast fan-out and bytes | Cost and leak detection | Large global fan-out or unusual room size |
| Send queue depth / buffer saturation | Slow consumers | Any sustained saturation |
| Disconnect reasons | Proxy, heartbeat, deploy | Shift toward `ping timeout` or transport error |
| Shared-adapter errors | Cross-instance delivery | Any sustained error |

Use connection IDs and principal IDs in logs; never log tokens, cookies or full payloads. Correlate a command, its acknowledgement and any resulting job by request ID.

## Verification

1. Two replicas, two clients in one room: a broadcast from each replica reaches both clients.
2. Shared adapter stopped: record whether local delivery continues and whether readiness fails.
3. One client stops reading: it disconnects at the buffer limit; other clients stay healthy.
4. Payload above the limit: the connection or message is rejected with the documented code.
5. Heartbeat: a paused client is detected within `pingInterval + pingTimeout`; a healthy idle client survives the proxy idle timeout.
6. `SIGTERM`: readiness fails, upgrades stop, work drains, clients reconnect with jitter, and the process exits before the platform kill.
7. Presence: a killed process leaves no permanent online user after the TTL.

## Sources

- NestJS documentation, *Adapters* (`maxPayload`, `maxSendBufferSize`, `maxConcurrentMessages`, graceful shutdown; checked 2026-12-07): https://docs.nestjs.com/websockets/adapter
- NestJS documentation, *Lifecycle events* (hook ordering; checked 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- Socket.IO documentation, *Using multiple nodes* (sticky sessions, proxy timeouts; checked 2026-12-07): https://socket.io/docs/v4/using-multiple-nodes/
- Socket.IO documentation, *Server options* (`maxHttpBufferSize`, heartbeat defaults; checked 2026-12-07): https://socket.io/docs/v4/server-options/
- Socket.IO documentation, *Redis adapter* (Pub/Sub, trusted-network warning, outage behavior; checked 2026-12-07): https://socket.io/docs/v4/redis-adapter/
- Redis documentation, *Pub/Sub* (channels and sharded Pub/Sub; checked 2026-12-07): https://redis.io/docs/latest/develop/interact/pubsub/
- Kubernetes documentation, *Pod lifecycle — container termination* (grace period and `SIGTERM`; checked 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
