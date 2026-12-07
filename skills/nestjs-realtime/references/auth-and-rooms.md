# Authentication, authorization and rooms

## When to load this reference

Load when designing who may connect, what a socket may subscribe to, how tenant isolation is enforced, how credential changes revoke access, or how gateway errors and acknowledgements are shaped. It covers enforcement points and room derivation; token format and policy design stay with the authentication and security skills.

## Authentication before the first message

An authenticated handshake is necessary but not sufficient. The gate matters because resources are allocated before any handler runs.

| Transport | Reject before handlers | Notes |
|---|---|---|
| Socket.IO | `server.use((socket, next) => ...)` in `afterInit()`, or `allowRequest` | Middleware runs once per connection, before the socket is connected; `next(new Error(...))` produces `connect_error` |
| `WsAdapter` | `verifyClient` in the gateway options | The HTTP upgrade is rejected; no Nest handler is invoked |
| Any adapter | Do not use async `handleConnection()` as a gate | Nest does not await it, so messages arriving early are still processed |

Credential placement:

| Carrier | Pros | Cons and rules |
|---|---|---|
| `Authorization` header | Standard, not logged by default, works for non-browser clients | Browser `WebSocket` cannot set custom headers; Socket.IO can send it via the client transport or `auth` payload |
| Cookie | Works for browser upgrades; `HttpOnly`, `Secure`, `SameSite` apply | Cross-site sockets need correct `SameSite` and CORS/credentials policy; CSRF-like risks remain |
| Socket.IO `auth` payload | Explicit, available as `socket.handshake.auth` | Visible to client code; must still be validated and never trusted as identity |
| Query string | Simple for clients that cannot set headers | Recorded by proxies, browsers, logs and metrics; avoid, and redact if unavoidable |

Handshake checklist:

1. Verify signature, issuer, audience, expiry and revocation with the same verifier HTTP uses; do not reimplement token parsing in the gateway.
2. Resolve the principal and tenant from trusted server data, then attach them to server-controlled socket state.
3. Check `Origin` for browser clients; treat a missing origin as untrusted unless the client class is known. Enforce a setup timeout so an unauthenticated socket cannot stay open.
4. Log the principal ID, connection ID and result, never the token, cookie or full handshake headers.

## Authorization on every action

A socket is a long-lived capability. Permission changes after connection must take effect without waiting for reconnect.

| Enforcement point | Implementation | Denial behavior |
|---|---|---|
| Join/subscribe | Compare requested resource with current membership loaded server-side | Emit a typed error; do not join |
| Sensitive command | Run the same policy/guard used by the HTTP path | Emit a typed error; optionally close on repeated abuse |
| Delivery | Filter by current tenant/resource, or revalidate on a short interval | Skip delivery and revoke the room |
| Token expiry | Track expiry; require re-auth or close at expiry | Close with a policy-violation reason; client reconnects |
| Membership change | Publish an invalidation event; call `leave` on affected sockets | Remove room and presence immediately |

NestJS guards can run in a gateway context, but they do not automatically cover every `socket.join` or direct `server.emit`. Put the check in a service method that the guard and the join/delivery path both call; a guard on the handler is not a substitute for authorizing the room.

Rules:

- Never authorize from `data.tenantId`, `data.userId` or `data.room` alone. Load the principal's memberships from the database or policy service.
- Use opaque, server-generated room names that include the tenant and resource, for example `t:<tenantId>:order:<orderId>`. Prefixing makes accidental global broadcasts visible in review.
- Reject unknown or malformed room identifiers instead of joining a default room.
- Avoid `io.emit()` and wildcard rooms for tenant data; a global broadcast is a data leak waiting for one mistaken caller.
- Socket.IO rooms are server-only and are not shared between servers. `io.to(room)` works across replicas only through a shared adapter.

## Room lifecycle

| Stage | Action | Evidence |
|---|---|---|
| Connect | Authenticate, resolve principal, register connection | Audit record with connection ID |
| Subscribe | Authorize, then `join` a derived room | Join log with principal, room and decision |
| Reconnect | Re-authenticate, re-derive rooms, resubscribe | No inherited rooms from the previous socket |
| Permission change | Recompute rooms; `leave` removed ones; invalidate presence | Invalidation event and leave log |
| Token expiry | Require re-auth or close | Close reason and client behavior |
| Disconnect | `leave` all rooms (Socket.IO does this automatically), delete presence | Presence count and cleanup log |
| Server shutdown | Stop upgrades, notify, drain, close | Drain duration and close code |

Socket.IO removes a socket from all rooms on disconnect automatically. Application-level presence is not automatic: store it with a TTL or delete it in `handleDisconnect`, and reconcile periodically so a crashed process does not leave users online forever.

## Presence semantics

| Decision | Rule |
|---|---|
| Source of truth | Shared store or derived query, never an in-memory map only |
| TTL | Longer than the heartbeat interval, shorter than the time you accept a ghost user |
| Multi-device | One principal, many connections; presence is a set, not a row |
| Race | Idempotent removal prevents an old disconnect from deleting a new connection |

## Message and error contract

| Element | Rule |
|---|---|
| Event name | Namespaced and versioned, for example `order.status.v1`; document client-to-server versus server-to-client |
| Payload | Validated schema, bounded size, explicit optional fields; reject unknown shapes |
| Acknowledgement | Define whether it means received, validated or durably applied; include a request ID |
| Error event | Typed code, safe message and correlation ID; no stack, SQL or internal host |
| Close reason | Use a defined code such as policy violation, going away or message-too-big; document client handling |
| Ordering | Per resource only if the server enforces it; otherwise include a sequence or version |
| Compatibility | Additive fields first; remove or rename only after old clients are gone |

Use `WsException` for gateway errors where the adapter supports Nest exception filters. For raw `ws`, send a structured error frame and close only on unrecoverable failures. Never throw an HTTP-only exception and assume the socket client will understand it.

Acknowledgement rules:

- Returning a value from a Nest handler sends an implicit acknowledgement; use the ack callback when you need full control, and call it exactly once.
- Do not acknowledge before validation; a client that treats acknowledgement as success will retry or duplicate a rejected command.
- If the command triggers durable work, acknowledge acceptance with a job or event ID and report completion through a separate event.
- Retries after a missing acknowledgement must be idempotent on a client-supplied request ID.

## Revocation and re-authorization

Test at least these sequences:

1. Connect, join a tenant room, then remove membership and publish an invalidation. Expect the socket to leave and stop receiving within the documented bound.
2. Connect with a token that expires while connected. Expect re-auth or a deterministic close, not indefinite access.
3. Connect twice as the same user. Expect both devices to receive permitted events and presence to show one principal.
4. Disconnect ungracefully. Expect TTL-based presence cleanup and no leaked rooms; a crafted cross-tenant join must be denied and audited.

## Sources

- NestJS documentation, *Gateways* (handshake hooks, `handleConnection` not a gate, guards apply, checked 2026-12-07): https://docs.nestjs.com/websockets/gateways
- NestJS documentation, *Guards* (gateway execution context, checked 2026-12-07): https://docs.nestjs.com/websockets/guards
- NestJS documentation, *Exception filters* (`WsException`, checked 2026-12-07): https://docs.nestjs.com/websockets/exception-filters
- Socket.IO documentation, *Middlewares* (connection middleware, `handshake.auth`, `connect_error`, checked 2026-12-07): https://socket.io/docs/v4/middlewares/
- Socket.IO documentation, *Rooms* (server-only rooms, automatic leave, per-server maps, checked 2026-12-07): https://socket.io/docs/v4/rooms/
- OWASP Cheat Sheet Series, *WebSocket Security* (authentication, authorization, origin, input handling, checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html
- IETF RFC 6455, *The WebSocket Protocol* (origin model and handshake; December 2011, checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc6455.html
