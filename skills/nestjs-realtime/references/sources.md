# Realtime source register

## When to load this reference

Load when a statement about gateway lifecycle, adapter limits, rooms, sticky sessions or Socket.IO defaults needs a version check, or when a review challenges a claim and you need the exact official page and the date it was checked. This register describes documentation, not the project's installed packages; always confirm those first.

## Version discovery

```bash
node -p "require('./node_modules/@nestjs/core/package.json').version"
node -p "require('./node_modules/@nestjs/websockets/package.json').version"
node -p "require('./node_modules/@nestjs/platform-socket.io/package.json').version" 2>/dev/null
node -p "require('./node_modules/@nestjs/platform-ws/package.json').version" 2>/dev/null
node -p "require('./node_modules/socket.io/package.json').version" 2>/dev/null
node -p "require('./node_modules/ws/package.json').version" 2>/dev/null
```

Record the package majors in the review note. The NestJS documentation site describes the current major at the time of reading and offers versioned pages (for example `/v11`); a project on an older major must use that version's page and its installed behavior.

## Claim-to-source map

| Claim | Source | Checked |
|---|---|---|
| A gateway is a provider and can inject dependencies; gateways are not instantiated until referenced by a module | NestJS, *Gateways* | 2026-12-07 |
| By default a gateway listens on the HTTP server port; `@WebSocketGateway(port, options)` can change port, namespace and server options | NestJS, *Gateways* | 2026-12-07 |
| `OnGatewayInit`, `OnGatewayConnection` and `OnGatewayDisconnect` map to `afterInit`, `handleConnection` and `handleDisconnect` | NestJS, *Gateways* | 2026-12-07 |
| Nest does not wait for an async `handleConnection()`; messages that arrive before it disconnects the client are still handled | NestJS, *Gateways* | 2026-12-07 |
| Guards, pipes, interceptors and exception filters apply to gateways; authorization belongs on handlers, not only the connection | NestJS, *Gateways* and *Guards* | 2026-12-07 |
| `WsException` is the WebSocket exception type for gateway filters | NestJS, *Exception filters* | 2026-12-07 |
| Socket.IO with multiple load-balanced instances needs sticky sessions or WebSocket-only clients; Redis alone is not enough | NestJS, *Adapters*; Socket.IO, *Using multiple nodes* | 2026-12-07 |
| `WsAdapter` has no namespaces and throws when the `namespace` option is set; separate paths can mimic channels | NestJS, *Adapters* | 2026-12-07 |
| `WsAdapter` parses `{ event, data }` by default and accepts a custom `messageParser` | NestJS, *Adapters* | 2026-12-07 |
| Current `IoAdapter`/`WsAdapter` limit concurrent messages per client (default 1000); `IoAdapter` also limits waiting messages (default 10000 per event) | NestJS, *Adapters* | 2026-12-07 |
| Current `WsAdapter` `maxPayload` default is 1 MiB from v12.5; earlier versions inherited the `ws` default of 100 MiB | NestJS, *Adapters* | 2026-12-07 |
| `WsAdapter` `maxSendBufferSize` defaults to 128 MiB | NestJS, *Adapters* | 2026-12-07 |
| `WsAdapter` supports `gracefulShutdown` with `gracePeriod` default 10000 ms; new upgrades receive 503 and clients close with 1001 | NestJS, *Adapters* | 2026-12-07 |
| Gateways close after `onModuleDestroy`/`beforeApplicationShutdown` and before `onApplicationShutdown` | NestJS, *Adapters* | 2026-12-07 |
| Socket.IO middleware runs once per connection, before the socket is connected, and `next(new Error(...))` returns `connect_error` | Socket.IO, *Middlewares* | 2026-12-07 |
| Socket.IO client credentials can travel in `auth` and are read from `socket.handshake.auth` | Socket.IO, *Middlewares* | 2026-12-07 |
| Rooms are server-only, sockets leave all rooms on disconnect, and room maps are per server | Socket.IO, *Rooms* | 2026-12-07 |
| The Redis adapter forwards broadcasts over Pub/Sub and stores no keys | Socket.IO, *Redis adapter* | 2026-12-07 |
| The Redis adapter still requires sticky sessions when polling is enabled; without Redis, packets reach only clients on the current server | Socket.IO, *Redis adapter* | 2026-12-07 |
| Redis adapter communication is not signed, encrypted or authenticated; Redis must be trusted and isolated | Socket.IO, *Redis adapter* | 2026-12-07 |
| Adapter 7.x requires Socket.IO 4.3.1 or later | Socket.IO, *Redis adapter* compatibility table | 2026-12-07 |
| Socket.IO `maxHttpBufferSize` defaults to 1 MB; `pingInterval` 25 s; `pingTimeout` 20 s; `connectTimeout` 45 s | Socket.IO, *Server options* | 2026-12-07 |
| Socket.IO `transports` defaults to polling plus WebSocket | Socket.IO, *Server options* | 2026-12-07 |
| Proxy read timeout must exceed `pingInterval + pingTimeout` or healthy connections close | Socket.IO, *Using multiple nodes* | 2026-12-07 |
| The WebSocket protocol uses an HTTP Upgrade handshake and an origin-based browser security model | IETF RFC 6455 | 2026-12-07 |
| WebSocket security requires origin checks, authentication, authorization and input validation | OWASP, *WebSocket Security* | 2026-12-07 |
| Pod termination sends `SIGTERM` and allows a configurable grace period before `SIGKILL` | Kubernetes, *Pod lifecycle* | 2026-12-07 |

## Version-sensitive statements

These must not be stated as universal:

- **Adapter defaults.** `maxPayload`, `maxSendBufferSize` and graceful-shutdown behavior are NestJS-version-specific. Current docs describe v12 behavior; older projects may have no such options.
- **Socket.IO server options.** Defaults change across 4.x minors, and feature support differs by adapter version.
- **Redis adapter features.** Connection state recovery is not supported by the Redis adapter in the documented compatibility matrix; do not promise seamless resume from it.
- **Framework lifecycle.** Hook order is documented, but whether the server closes connections before or after a hook depends on the adapter. Verify with the installed major.
- **Transport behavior.** A custom adapter can change framing, close codes and limits entirely. Read its source and tests.

## Rejected or unverified claims

| Claim | Status | Reason |
|---|---|---|
| "Redis adapter removes the need for sticky sessions" | False | Official docs state the opposite while polling is enabled |
| "Rooms work on `ws`" | False | `WsAdapter` has no room API; implement a registry |
| "Socket.IO delivery is durable" | False | It is a live connection; no persistence or replay guarantee |
| "A handshake check authorizes every future event" | False | The socket is a long-lived capability and permissions can change |
| "The gateway will handle any payload size" | Unverified | Depends on adapter limit, proxy limit and application memory |
| "`pingInterval + pingTimeout` is always 45 s" | Only at defaults | Both are configurable; read the running server options |

## Source dates

All pages above were read on 2026-12-07. Documentation content can change without a version marker, so a review that depends on a specific default should record the installed package version alongside the page date.

## Sources

- NestJS documentation, *Gateways*: https://docs.nestjs.com/websockets/gateways (checked 2026-12-07)
- NestJS documentation, *Adapters*: https://docs.nestjs.com/websockets/adapter (checked 2026-12-07)
- NestJS documentation, *Guards*: https://docs.nestjs.com/websockets/guards (checked 2026-12-07)
- NestJS documentation, *Exception filters*: https://docs.nestjs.com/websockets/exception-filters (checked 2026-12-07)
- NestJS documentation, *Lifecycle events*: https://docs.nestjs.com/fundamentals/lifecycle-events (checked 2026-12-07)
- Socket.IO documentation, *Using multiple nodes*: https://socket.io/docs/v4/using-multiple-nodes/ (checked 2026-12-07)
- Socket.IO documentation, *Server options*: https://socket.io/docs/v4/server-options/ (checked 2026-12-07)
- Socket.IO documentation, *Middlewares*: https://socket.io/docs/v4/middlewares/ (checked 2026-12-07)
- Socket.IO documentation, *Rooms*: https://socket.io/docs/v4/rooms/ (checked 2026-12-07)
- Socket.IO documentation, *Redis adapter*: https://socket.io/docs/v4/redis-adapter/ (checked 2026-12-07)
- IETF RFC 6455, *The WebSocket Protocol*: https://www.rfc-editor.org/rfc/rfc6455.html (December 2011; checked 2026-12-07)
- OWASP Cheat Sheet Series, *WebSocket Security*: https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html (checked 2026-12-07)
- Kubernetes documentation, *Pod Lifecycle*: https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ (checked 2026-12-07)
