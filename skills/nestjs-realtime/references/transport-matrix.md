# Realtime transport matrix

## When to load this reference

Load when you must identify the actual WebSocket transport before designing a gateway, when a room or namespace API is assumed without evidence, when a project moves between Socket.IO and `ws`, or when sticky sessions and load-balancer behavior are in question. Do not use this reference to choose a message broker or a durable delivery mechanism.

## Discovery

Start from installed packages and bootstrap code, not from the framework guide.

```bash
node -p "require('./node_modules/@nestjs/core/package.json').version"
node -p "require('./node_modules/@nestjs/websockets/package.json').version"
node -p "require('./node_modules/socket.io/package.json').version" 2>/dev/null
node -p "require('./node_modules/ws/package.json').version" 2>/dev/null
```

Then inspect:

| Evidence | Why it matters |
|---|---|
| `package.json` for `@nestjs/platform-socket.io`, `@nestjs/platform-ws`, `socket.io`, `ws` | Determines which built-in adapter is even available |
| `app.useWebSocketAdapter(...)` in bootstrap | The last adapter applied wins; a custom adapter may wrap either library |
| `@WebSocketGateway({ ... })` options | Port, `path`, `namespace`, `maxPayload` and other server options |
| `WebSocketAdapter` implementation | Custom framing, connection binding and close semantics |
| Client dependency (`socket.io-client`, browser `WebSocket`, another SDK) | A raw client cannot speak Socket.IO framing |
| Proxy/ingress configuration | Upgrade support, idle timeout, affinity and header forwarding |

Record the package majors. Behavior changed across v10–v12; the current documentation describes v12 features such as `gracefulShutdown` and a 1 MiB `WsAdapter` payload default from v12.5. Read an older project from its installed package.

## Adapter comparison

| Capability | Socket.IO (`IoAdapter`) | `ws` (`WsAdapter`) | Custom adapter |
|---|---|---|---|
| Wire protocol | Engine.IO handshake plus Socket.IO packets | Native WebSocket frames carrying `{ event, data }` by default | Defined by the adapter |
| Namespaces | Supported via `namespace` option | Not supported; `WsAdapter` throws if `namespace` is set | Adapter-specific |
| Rooms | Built-in `join`, `leave`, `to`, `in` | No room API; implement membership in application state | Adapter-specific |
| Acknowledgements | Per-event callback plus returned value | No native ack; reply by emitting an event | Adapter-specific |
| Browser fallback | HTTP long-polling, then upgrade | Direct WebSocket only | Adapter-specific |
| Multiple gateways | Namespaces or paths | Separate `path` per gateway; one upgrade listener | Adapter-specific |
| Shared multi-node fan-out | `@socket.io/redis-adapter` and other official adapters | Application-level pub/sub; no built-in adapter | Adapter-specific |
| Sticky sessions | Required while polling is enabled | Not required for the initial upgrade | Verify |

Socket.IO is the safer default when the client needs rooms, namespaces, acknowledgements and a polling fallback. `ws` is appropriate when the client speaks raw WebSocket, the payload is small and the application already owns membership and fan-out. Neither choice removes the need for authorization per join or event.

## NestJS adapter contract

A custom adapter implements `WebSocketAdapter`:

| Method | Responsibility |
|---|---|
| `create(port, options)` | Create the underlying server instance |
| `bindClientConnect(server, callback)` | Bind the connection event |
| `bindClientDisconnect(client, callback)` | Bind disconnection and cleanup (optional) |
| `bindMessageHandlers(client, handlers, process)` | Route inbound frames to Nest message handlers |
| `close(server)` | Terminate the server during shutdown |

`IoAdapter` is extended by overriding `createIOServer(port, options)` and attaching the shared adapter constructor. A Redis example requires two clients: one for publishing and one for subscribing. Current `IoAdapter` accepts `maxConcurrentMessages` (default 1000) and `maxWaitingMessages` (default 10000 per event); a client exceeding the waiting limit is disconnected.

`WsAdapter` accepts a `messageParser` when the client does not send `{ event, data }`, an `unclaimedUpgradeTimeout` when another upgrade listener shares the HTTP server, `gracefulShutdown`, `gracePeriod` (default 10000 ms), `maxConcurrentMessages` (default 1000), `maxPayload` and `maxSendBufferSize` (default 128 MiB).

## Rooms and namespaces without Socket.IO

`WsAdapter` has no rooms. If the project needs them, do not call Socket.IO APIs that do not exist. Choose one:

1. Migrate the server and client to `@nestjs/platform-socket.io` deliberately, including the client library and sticky-session plan.
2. Keep `ws` and maintain an application registry: connection ID to principal, principal to resource subscriptions, resource to connection IDs. Fan-out is a local loop over the registry plus a shared pub/sub layer for other replicas.
3. Use one gateway per path (for example `/orders`, `/presence`) and treat the path as the channel boundary; authorization still applies per message.

Namespace-like isolation on `ws` is a deployment decision, not a framework feature. Document how a client selects the path and how the server rejects an unknown path.

## Sticky sessions and proxies

Socket.IO's polling transport sends multiple HTTP requests for one logical session. Without affinity, a later request can reach an instance that does not know the session and returns HTTP 400. The shared Redis adapter forwards broadcasts; it does not share the session handshake. Therefore:

| Situation | Required action |
|---|---|
| Socket.IO with default transports | Enable cookie- or IP-based affinity at the load balancer, or force WebSocket-only on the client |
| Socket.IO with `transports: ['websocket']` | Affinity is not required for session continuity; verify the proxy allows Upgrade |
| `WsAdapter` direct upgrade | No affinity for the socket itself; HTTP requests still follow normal routing |
| Multiple gateway paths on one HTTP server | Confirm which listener answers the upgrade; raise `unclaimedUpgradeTimeout` if another listener authenticates asynchronously |

Proxy checklist:

- Forward `Upgrade` and `Connection` headers and use HTTP/1.1 to the upstream.
- Keep proxy read/idle timeout above heartbeat interval plus timeout. Socket.IO's defaults are 25 s and 20 s, so a 60 s idle timeout is commonly required; the exact value must exceed the installed configuration.
- Preserve client IP and scheme headers only from trusted proxies; never trust a client-supplied forwarding header for affinity or authorization.
- Test the real ingress. A local gateway that works and a three-replica deployment returning 400 is almost always affinity or upgrade configuration.

## Migration and compatibility

| Change | Risk | Verification |
|---|---|---|
| Socket.IO to `ws` | Rooms, namespaces, acks and polling fallback disappear | Inventory every room and ack call; rewrite membership and client reconnect |
| `ws` to Socket.IO | Client bundle and protocol change; sticky sessions may become necessary | Test polling fallback and proxy affinity before rollout |
| Custom adapter upgrade | Framing, close codes and error frames may change | Run the real client against the new adapter in staging |
| Adding a shared adapter | Cross-instance fan-out begins, but Redis becomes a dependency | Test adapter outage; confirm local delivery behavior |

## Decision rules

- If the client is a browser app using Socket.IO already, keep Socket.IO unless there is a measured reason to migrate.
- If the server needs rooms but the project uses `WsAdapter`, either migrate or build an explicit subscription registry; never assume rooms exist.
- More than one replica plus any cross-instance broadcast makes a shared adapter mandatory; otherwise document local-only delivery as a known limitation.
- Without load-balancer affinity, do not deploy multi-replica Socket.IO polling unless clients force WebSocket-only.

## Sources

- NestJS documentation, *Gateways* (adapter installation, namespace and path options, lifecycle, current v12 docs; checked 2026-12-07): https://docs.nestjs.com/websockets/gateways
- NestJS documentation, *Adapters* (`IoAdapter`, `WsAdapter`, custom adapter methods, limits, graceful shutdown; checked 2026-12-07): https://docs.nestjs.com/websockets/adapter
- Socket.IO documentation, *Using multiple nodes* (sticky sessions, disabling polling, proxy timeout; checked 2026-12-07): https://socket.io/docs/v4/using-multiple-nodes/
- Socket.IO documentation, *Server options* (`maxHttpBufferSize`, `pingInterval`, `pingTimeout`, `transports`; checked 2026-12-07): https://socket.io/docs/v4/server-options/
- `ws` documentation, *WebSocketServer options* (`maxPayload`, `perMessageDeflate`; checked 2026-12-07): https://github.com/websockets/ws/blob/master/doc/ws.md
