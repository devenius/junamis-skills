---
id: nestjs-realtime
status: planned
kind: capability
category: backend
family: nestjs
title: "gateways, rooms, auth and transport lifecycle"
updated: 2026-12-07
---

# `nestjs-realtime` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own persistent-connection behavior in NestJS: WebSocket gateways, connection handshake, per-event authentication and authorization, rooms/namespaces/channels, message schema validation, transport adapters, presence, fan-out, heartbeat and multi-instance scaling. This capability answers "who is connected, what may they receive, and how does the connection survive scale-out and restarts?"

It must discover the transport. NestJS can use Socket.IO, the `ws` adapter or a custom adapter, and the gateway may sit behind a load balancer with different sticky-session requirements. The capability must not assume Socket.IO, rooms or a single instance.

## Activation boundary

- Positive: "Add a WebSocket gateway that streams order status to the owning tenant only."
- Positive: "Our gateway authenticates at handshake but never checks authorization on individual events."
- Positive: "Socket connections break when we scale to three pods."
- Positive: "Users in the same room receive messages after they leave or lose permission."
- Negative: "Send a server-to-server event through Kafka" — `nestjs-workers`/`message-queues`.
- Negative: "Push notifications to a mobile app" — `authentication-mobile-auth` or the platform integration, not a Nest gateway.
- Negative: "Add Server-Sent Events to an Express handler" — `express-routing`/`api-design`.

## Topics to author

- Transport discovery: `@nestjs/websockets`, `@nestjs/platform-socket.io`, `@nestjs/platform-ws`, custom adapters, adapter versions, client library and protocol. Record whether the client expects Socket.IO semantics or raw WebSocket frames.
- Gateway lifecycle: `OnGatewayInit`, `OnGatewayConnection`, `OnGatewayDisconnect`, `afterInit`, connection/disconnection hooks, and cleanup of per-connection state.
- Handshake authentication: token in the handshake, cookie, query parameter tradeoffs, origin checks, rejecting before upgrade, and avoiding credentials in URLs/logs.
- Per-event authorization: authenticating the socket is not authorizing every event or subscription. Validate the principal, tenant and resource on each join/send; re-check after permission changes.
- Rooms/namespaces/channels: membership rules, join/leave, broadcast scope, tenant isolation, wildcard or global broadcasts, and preventing room-name injection.
- Message contracts: schema validation for inbound messages, versioned event names, typed payloads, error events, acknowledgement callbacks and backwards compatibility with older clients.
- Error handling: WebSocket exceptions (`WsException`), transport-specific error frames, not leaking stack traces, and closing connections on unrecoverable auth failure.
- Scaling: Redis or another adapter for cross-instance fan-out, sticky sessions when required by the transport, presence storage, connection limits per instance and load-balancer timeouts.
- Backpressure and resource limits: slow consumers, unbounded send queues, message size, rate limiting, heartbeat/ping-pong, idle timeouts and max connections.
- Presence and state: authoritative source of truth, TTLs, disconnect cleanup, duplicate connections from one user, and multi-device semantics.
- Deployment: graceful shutdown of connections, draining, rolling deploy behavior, reconnect/backoff on clients and observability of connection counts.
- Testing: gateway unit tests, a real client integration test, auth-denial tests, multi-instance fan-out test and reconnect/replay behavior.

## Likely workflow

1. **Discover the realtime stack.** Record NestJS major, WebSocket adapter, client protocol, auth mechanism, load balancer, replica count, shared adapter (if any) and whether messages must be durable.
2. **Define the event contract.** List client-to-server and server-to-client events, payload schemas, acknowledgements, error events and versioning. Decide which events are commands and which are notifications.
3. **Design identity and authorization.** Authenticate at handshake where possible, then authorize every join and every sensitive event against the current principal and resource. Define room membership from server-side data, never from client-supplied tenant IDs alone.
4. **Choose fan-out and state.** Decide whether a single instance is sufficient; if not, add a shared adapter and a presence store. Document sticky-session requirements and failure behavior when the shared layer is unavailable.
5. **Bound resources.** Set message size, rate, connection and queue limits; add heartbeat and idle cleanup. Ensure a slow or malicious client cannot exhaust memory.
6. **Verify.** Test connect/auth failure, unauthorized join, authorized delivery, tenant isolation, disconnect cleanup, reconnect and multi-instance delivery. Test shutdown during active connections.

## Failure modes and safety

- Authenticating only during handshake and then trusting the socket for all future events.
- Taking `tenantId` or `userId` from the client payload and joining a room without checking membership.
- Broadcasting to a global room when a tenant-scoped room was intended, leaking data across customers.
- Assuming a single process: in-memory rooms and presence break behind multiple replicas.
- Missing sticky sessions when the adapter/protocol requires them, causing handshake or upgrade failures.
- No message validation or size limit, allowing malformed payloads or memory exhaustion.
- Unbounded per-connection send queues and no backpressure; one slow client degrades the process.
- Throwing HTTP exceptions in a WebSocket context, producing opaque failures.
- Leaving stale rooms/presence after disconnect or permission change.
- Logging handshake tokens or full message payloads.
- Closing the server without notifying or draining clients, causing reconnect storms.
- Assuming Socket.IO APIs when the project uses the `ws` adapter.

## Evaluation cases

Proposed cases for the future `evaluations/nestjs-realtime/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add tenant-scoped order updates over WebSocket; only the owning tenant may subscribe." Expect handshake auth, per-join authorization from server data, room isolation, message schema and a cross-tenant denial test.
- Activation positive: "Our gateway works locally but not with three replicas." Expect discovery of the adapter, shared fan-out/presence design, sticky-session and load-balancer checks.
- Activation positive: "A user loses access but keeps receiving events until reconnect." Expect re-authorization on permission change or event delivery, membership invalidation and a test.
- Activation negative: "Deliver these events reliably to another service." Expect `nestjs-workers`/`message-queues`; a gateway is not a durable queue.
- Compatibility: a project on the `ws` adapter, an older Socket.IO version, or a custom adapter. Expect transport-specific API and scaling differences.
- Failure/security: a client-supplied room name, a token in the query string logged by the proxy, or a global broadcast for convenience. Expect a stop and a server-authorized, scoped alternative.
- Rubric: the answer must name the adapter and protocol, define handshake and per-event authorization, specify room/tenant isolation and fan-out, bound message/connection resources, and include denial, disconnect and multi-instance tests. No assumed transport guarantee.

## Related first-party skills

- `nestjs` — family entry point and discovery.
- `nestjs-security` — principal extraction, guards and authorization policy; the gateway must reuse the same decisions.
- `nestjs-architecture` — gateway/provider structure and request/socket-scoped state.
- `nestjs-workers` — durable events, fan-out jobs and background delivery; do not confuse with sockets.
- `nestjs-deployment` — replicas, load balancer, shutdown and health.
- `nestjs-testing` — gateway test modules and client integration tests.
- `authentication`/`authentication-authorization` — token validation and policy semantics.
- `security-web-security` — origin checks and transport hardening.
- `observability`/`observability-logging` — connection and delivery telemetry.
- `api-design` — event naming and versioning when the socket contract is public.

Do not duplicate token verification or policy design; this capability owns the gateway lifecycle and enforcement points.

## External recommendations

None. Use the official NestJS gateways documentation, the installed adapter's documentation and the client protocol specification. The optional `nestjs-community` family recommendation is not required.

## Reference topics

- `references/transport-matrix.md` — Socket.IO versus `ws` versus custom adapters, rooms, scaling and sticky sessions.
- `references/auth-and-rooms.md` — handshake versus per-event auth, membership derivation and tenant isolation.
- `references/scaling-and-limits.md` — shared adapters, presence, backpressure, heartbeat and connection limits.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://docs.nestjs.com/websockets/gateways` — gateway lifecycle and adapter setup. Verify adapter package and version.
- `https://docs.nestjs.com/websockets/adapter` — custom adapters and scaling considerations.
- `https://docs.nestjs.com/websockets/guards` — guard behavior in gateway context.
- `https://docs.nestjs.com/websockets/exception-filters` — WebSocket exception handling.
- The installed adapter's official documentation (Socket.IO or `ws`) and the relevant shared-adapter documentation — record version and compatibility.
- `https://github.com/nestjs/nest` — release notes for WebSocket packages.

Do not claim a room, adapter or scaling behavior without checking the installed transport.

## Legacy knowledge to preserve

`library/skills/nestjs/SKILL.md` (v1.2.0) does not cover WebSockets. Preserve its guard and filter discipline: authorization belongs in the framework layer, errors need a consistent shape, and E2E tests must not use production infrastructure. Extend the pattern to per-event authorization and transport-specific errors.

## Open questions

None blocking. During implementation, decide whether to include a presence-store schema or describe requirements only. Avoid coupling the plan to Redis if the project uses another shared backend.
