---
name: realtime-websockets
description: "Use when a WebSocket is the transport and the work is the connection itself: the RFC 6455 opening handshake and HTTP upgrade, proxy and load-balancer requirements, authenticating at connect versus per message, heartbeat and reconnect with backoff, backpressure and bounded send queues, message framing and size limits, and scaling fan-out through a pub/sub backplane. Covers browser and server clients, close codes, origin checks, and compression risk."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: realtime
  category: product-integrations
  kind: capability
---

# WebSockets

## Purpose and activation

Make a WebSocket connection correct, secure and operable end to end. The protocol is small; the surrounding system is not. A socket that opens in development can fail at a proxy that drops the hop-by-hop upgrade headers, authenticate a user once and never again, grow memory under a slow client, or reconnect in a synchronized storm after a deploy. This skill owns the connection lifecycle, auth, rooms and reconnect, and hands shared-state questions to `realtime-synchronization`.

Activate when:

- implementing or reviewing a WebSocket server, client or gateway;
- the handshake fails, the connection drops, or reconnection misbehaves;
- choosing where to authenticate and how to authorize rooms or actions;
- a slow consumer, memory growth or message-size limit needs handling;
- scaling sockets across replicas needs a backplane;
- a proxy, load balancer or CDN sits between client and server.

## When not to use

- **One-way server push over HTTP**: use `realtime-sse`.
- **Shared state, presence, ordering, conflict resolution or offline**: use `realtime-synchronization`.
- **Broad transport choice across the family**: use `realtime`.
- **Public contract design for the message schema**: use `api-design` and `api-design-rest`.
- **Identity, session lifetime or policy mechanics**: use `authentication` and `authentication-authorization`; enforce them here.
- **Ingress, TLS, autoscaling or rollout**: use `devops` and `devops-deployment`.
- **A plain HTTP endpoint that only returns JSON**: use `backend-http-api`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runtime and library | Node/browser/other version, server library (`ws`, `uWebSockets`, framework adapter), client library. Read the lockfile. |
| Server shape | HTTP server, upgrade handler, process manager, replicas, whether connection state is in memory. |
| Proxy path | nginx/Envoy/ALB/CDN, HTTP version, `Upgrade` handling, idle timeout, buffering, max frame or payload. |
| Handshake | Path, subprotocol, origin check, cookies or ticket, where identity is established. |
| Auth | Credential type, lifetime, logout, revalidation interval, per-message authorization. |
| Rooms | Subscribe/unsubscribe messages, membership source, tenant scoping, fan-out width. |
| Delivery | Ordering key, sequence, dedupe, resume cursor, replay window, at-most vs at-least once. |
| Client | Browsers, mobile, background tab behavior, reconnect policy, offline queue, multi-tab. |
| Limits | Max connections, max message size, rate limit, send-queue bound, heartbeat interval. |
| Observability | Open connections, messages in/out, send-queue depth, drops, reconnect rate, close-code histogram. |
| Acceptance | Reconnect-without-loss, auth-after-logout, slow-consumer behavior, two-replica delivery, load threshold. |

## Workflow

1. **Confirm the transport.** If the stream is one-way, stop and use `realtime-sse`. If the question is shared state, use `realtime-synchronization`.
2. **Trace the handshake.** Client `GET` with `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Key`, `Sec-WebSocket-Version: 13`; server replies `101 Switching Protocols` with `Sec-WebSocket-Accept` = base64(SHA-1(key + `258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)). Over HTTP/2, RFC 8441 uses extended `CONNECT` with `:protocol = websocket` and no `Upgrade`/`Connection` headers.
3. **Verify the proxy path.** Confirm the proxy forwards `Upgrade` and `Connection`, speaks HTTP/1.1 to the origin where required, and has a read timeout longer than the heartbeat. See [handshake and proxies](references/handshake-and-proxies.md).
4. **Choose the auth model.** Browser clients cannot set arbitrary headers, so the practical options are cookies, a short-lived ticket in the URL, a subprotocol, or a first-message token. Prefer a ticket or first message over a long-lived token in the query string. Authorize every subscribe and action.
5. **Design the lifecycle.** Heartbeat (server ping/pong; app-level ping if the client must participate), close codes, reconnect with exponential backoff and jitter, and resume from a cursor.
6. **Bound the queues.** Per-connection and per-room send buffers, coalescing, drop-with-resync, or disconnect. Read `bufferedAmount` on the client and queue depth on the server.
7. **Define framing.** Text vs binary, a message envelope with type and id, size limits, UTF-8 validation, and whether to negotiate compression.
8. **Add a backplane before scaling.** Publish to a shared channel so any node can reach any subscriber; externalize presence and rooms.
9. **Verify.** Test the failure paths, then report what passed, what failed and what was not run.

## Correctness, security and operations

- **Handshake is HTTP.** Reject bad method, version, key or origin with an HTTP error before upgrading. Check `Origin` against an exact allowlist; browsers send it and scripts cannot forge it, but non-browser clients can, so it is not authentication.
- **Authenticate, then authorize.** A valid handshake identity is not room access. Check membership at subscribe and per privileged action; close on logout, expiry or role change.
- **Do not trust messages.** Validate structure, size and types; cap payloads; rate-limit; treat content as hostile for XSS, injection and deserialization.
- **Transport and compression.** Use `wss` in production. `permessage-deflate` (RFC 7692) can enable CRIME/BREACH-style leaks when secrets and attacker input share a compressed message; disable it or separate secret-bearing messages.
- **Close cleanly.** Use meaningful codes: `1000` normal, `1001` going away, `1008` policy, `1009` too big, `1011` internal error, `1012` restart, `1013` try later, `1014` bad gateway. `1005`, `1006` and `1015` are reserved and must not be sent. Application codes use `3000`–`4999`.
- **Bound resources.** Max connections, max message size, per-IP and per-user rate limits, send-queue caps, and a heartbeat that reaps dead peers.
- **Version-dependent.** Browser API, Node client, server library, proxy defaults and HTTP version differ. Name the version and how it was discovered.

### Message framing and limits

A WebSocket delivers a stream of messages, not a stream of application objects. Define the envelope once and validate it everywhere.

- **Envelope:** a `type`, an `id` (for dedupe and correlation), a `version`, a timestamp and a payload. Keep control messages (`ping`, `subscribe`, `ack`, `resync`) distinct from data messages.
- **Text vs binary:** text frames must be valid UTF-8 (a violation is close code `1007`); binary frames suit protobuf, MessagePack or media. Do not mix encodings without a discriminator.
- **Size limits:** cap the payload at the server library, at the reverse proxy, and in application validation. Oversized input closes with `1009` or is rejected before allocation.
- **Fragmentation:** the library reassembles fragments; treat the reassembled message as one unit and enforce the limit after reassembly, not per frame.
- **Idempotency:** include a client-generated id so a retried command applies once; the server keeps a dedupe window.
- **Heartbeat messages:** keep them tiny and separate from data so a slow consumer's queue is not inflated by liveness traffic.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Handshake 400 or hangs | Proxy dropped `Upgrade`/`Connection`, or spoke HTTP/1.0 | Forward both headers explicitly; set HTTP/1.1 to origin; verify with `curl -i` upgrade |
| Connects then dies at ~60s | Idle proxy read timeout | Heartbeat below the timeout; raise timeout for the route |
| Auth valid forever | Only checked at handshake | Revalidate, close on logout/expiry, per-action checks |
| Cross-site hijack | Origin not checked; cookie auth | Exact origin allowlist; SameSite cookies; CSRF token where applicable |
| Memory growth | Unbounded send queue | Bound, coalesce, drop with resync, or disconnect slow clients |
| Duplicate/out-of-order | No sequence or dedupe | Per-key sequence, idempotent apply, cursor resume |
| Reconnect storm | All clients retry together | Exponential backoff with jitter and a cap |
| Message too large | No limit or maxPayload | Enforce size at the edge and in the library |
| Compression leak | `permessage-deflate` on mixed content | Disable or isolate secret-bearing messages |

Deeper diagnostics are in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
node --version
# handshake, headers and status
curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" \
  -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" \
  https://app.example.com/socket
pnpm test
```

Task-specific evidence:

- a browser network trace showing `101` and the negotiated subprotocol, through the real proxy;
- a reconnect test: kill the server, confirm backoff, resume without gap or duplicate;
- an auth test: after logout or role change, the socket stops receiving private events;
- a slow-consumer test showing the bounded behavior (drop with resync or disconnect) and stable memory;
- a two-replica test: publish on node A, receive on node B;
- a load run with connection count, message rate, memory, queue depth and close-code histogram.

Complete when the handshake and proxy path are proven, the auth model is stated with revalidation, lifecycle and close codes are defined, queues are bounded, framing and limits are set, a backplane exists before scale-out, and each claim is backed by a test that ran or is labeled unrun.

## Related first-party skills

- `realtime` — family entry for transport and topology decisions.
- `realtime-sse` — when the stream becomes one-way.
- `realtime-synchronization` — ordering, presence, optimistic updates, resumable state.
- `api-design`, `api-design-rest` — message envelope and subscription contract.
- `authentication`, `authentication-authorization`, `authentication-sessions` — identity, policy, connection lifetime.
- `security-web-security`, `security-secrets` — origin, XSS, token handling.
- `backend-http-api`, `backend-resilience` — the HTTP side, timeouts and load shedding.
- `devops-deployment`, `observability-metrics`, `testing-load` — ingress, telemetry, load evidence.

## External recommendations

None. No verified entry in `catalog/external-skills.yaml` applies to WebSocket work. Use the RFCs, the WHATWG standard, MDN and OWASP guidance cited below.

## Sources

- RFC 6455, *The WebSocket Protocol*, December 2011. https://www.rfc-editor.org/rfc/rfc6455.html — accessed 2026-12-08.
- RFC 8441, *Bootstrapping WebSockets with HTTP/2*, September 2018. https://www.rfc-editor.org/rfc/rfc8441.html — accessed 2026-12-08.
- RFC 7692, *Compression Extensions for WebSocket*, December 2015. https://www.rfc-editor.org/rfc/rfc7692.html — accessed 2026-12-08.
- WHATWG, *WebSockets Standard*, Living Standard, last updated 2026-11-12. https://websockets.spec.whatwg.org/ — accessed 2026-12-08.
- MDN, *WebSocket*, *CloseEvent.code*, *Writing WebSocket servers*. https://developer.mozilla.org/en-US/docs/Web/API/WebSocket — accessed 2026-12-08.
- OWASP, *WebSocket Security Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html — accessed 2026-12-08.
- nginx, *WebSocket proxying*. https://nginx.org/en/docs/http/websocket.html — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Handshake and proxies](references/handshake-and-proxies.md) | Debugging the upgrade, HTTP/2 bootstrapping, or proxy/load-balancer configuration |
| [Lifecycle, auth and reconnect](references/lifecycle-auth-reconnect.md) | Designing authentication, heartbeat, close codes, backoff or resume |
| [Scaling and backpressure](references/scaling-and-backpressure.md) | Bounding queues, handling slow consumers, or adding a pub/sub backplane |
| [Failure modes](references/failure-modes.md) | A connection or delivery symptom needs a cause and a recovery |
| [Sources](references/sources.md) | Checking the exact version, code or date behind a claim |
