---
name: realtime
description: "Use for broad real-time and event-driven user-feature work that crosses transport, scaling, auth and delivery concerns: choosing push versus poll, picking a transport, shaping fan-out topology, and sequencing a realtime change without a rewrite. Entry point to the realtime family; discovers the transport, scaling layer and auth model, then selects the smallest useful set of children (realtime-websockets, realtime-sse, realtime-synchronization) plus api-design, authentication and devops skills, naming what it deliberately leaves out."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: realtime
  category: product-integrations
  kind: domain
---

# Realtime

## Purpose and activation

Plan and review features where data must reach a user without a manual refresh or a fresh page load: live dashboards, chat, notifications, collaborative editing, presence, order or payment status, multiplayer cursors and activity feeds. The family exists because transport, fan-out, identity and consistency are coupled. A WebSocket that authenticates once at connect leaks data after logout; a reconnecting client that replays without a cursor duplicates events; a per-node in-memory room silently splits when a second replica appears. Fixing each symptom locally produces a demo that works on one laptop and fails behind a load balancer.

The outcome is a scoped decision record plus an ordered change plan: the chosen transport and why, the fan-out topology, the delivery guarantees, the auth model, and one observable acceptance check per change. Not a rewrite, not a tour of every realtime topic.

Activate when:

- the request is broad ("add live updates", "review our realtime stack") and no single realtime concern owns it;
- several concerns interact: transport, rooms, reconnect, auth, presence, ordering and scale;
- the same symptom could come from more than one layer, such as "updates stop after a while" from a proxy timeout, a missing heartbeat or a dead subscription;
- adding a replica, a mobile client or a serverless deploy changes assumptions about process-local state;
- the task asks whether realtime is even warranted, or what to fix first.

Deactivate once the task resolves to one child or one cross-domain skill; load that directly.

## When not to use

- **One transport's mechanics**: use `realtime-websockets` or `realtime-sse`.
- **Client/server state reconciliation, ordering, presence or offline**: use `realtime-synchronization`.
- **Public API contract design** (resources, status codes, versioning, OpenAPI): use `api-design` and its children.
- **Identity, sessions, tokens or authorization policy**: use `authentication` and `authentication-authorization`; this family only places the enforcement point.
- **Deployment, ingress, autoscaling or infra**: use `devops` and `devops-deployment`.
- **Ordinary request/response server work**: use `backend`.
- **A live outage**: stabilize and roll back first, then resume design.
- **A one-off interactive widget with no server push**: plain `frontend-data-fetching` may be enough.

## Project discovery

Record evidence, not "a typical realtime app". Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Transport in use | WebSocket, SSE, long-poll, HTTP streaming, WebRTC data channel, managed service, or none yet. Read the client code and network tab. |
| Server stack | Runtime and framework version, HTTP server, process manager, replica count, whether the upgrade handler exists. |
| Scaling layer | Single process, in-memory rooms, Redis/NATS/Postgres pub-sub, broker, or a managed realtime provider. Which process owns each connection. |
| Auth model | Cookie at handshake, bearer token, signed ticket, first-message auth, per-message checks. Session lifetime and logout behavior. |
| Fan-out | Room/channel model, subscription source, who publishes, broadcast vs targeted, per-tenant isolation. |
| Delivery semantics | Ordering, duplicates, at-least-once vs best-effort, cursor/resume, presence TTL, replay window. |
| Client behavior | Browsers, mobile, background tabs, reconnect policy, backoff, offline queue, multi-tab. |
| Edge and proxies | CDN, load balancer, reverse proxy, HTTP version, idle timeout, buffering, connection limits. |
| Load and limits | Expected concurrent connections, messages per second, payload sizes, file-descriptor and memory budget. |
| Observability | Connection counts, reconnect rate, delivery lag, dropped messages, error rates, alert ownership. |
| Acceptance | The observable outcome: a latency target, a reconnect-without-loss test, a load threshold or a duplicate check. |

If the transport, scaling layer or auth model cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: what the user sees, how fresh it must be, and how success is observed.
2. **Inventory the stack.** Complete the discovery table; run the version commands.
3. **Decide push versus poll.** Use the table below. Many "realtime" needs are a short poll or a webhook plus cache invalidation.
4. **Pick the transport.** Choose WebSocket, SSE, long-poll or a hybrid by direction, payload, infrastructure and client constraints.
5. **Shape fan-out.** Decide single-node vs backplane, room granularity, presence store and authorization at subscribe time.
6. **Fix delivery guarantees.** Ordering key, dedupe, cursor/resume, retention and backpressure policy before adding features.
7. **Select children and cross-domain skills.** Use the tables below; name the owner for each concern and what is left out.
8. **Define acceptance.** One observable check per change: a reconnect test, a duplicate check, a load scenario, a metric threshold.
9. **Stage and verify.** Ship the smallest change behind a flag, exercise the failure path, confirm rollback, report residual risk.

### Push versus poll

| Question | Prefer push | Prefer poll or webhook |
|---|---|---|
| Freshness needed | Seconds or less | Minutes or more |
| Update frequency | Bursty or unpredictable | Regular and cheap |
| Client count | Many idle clients | Few clients |
| Infrastructure | Persistent connections supported | Stateless, serverless, or proxies with short timeouts |
| Data shape | Small deltas | Large snapshots |
| Recoverability | Cursor/replay available | Last value is enough |
| Cost | Connection and fan-out cost acceptable | Request volume acceptable |

If a short poll meets the freshness target, say so and stop; do not build a socket.

### Transport selection

| Transport | Choose when | Avoid when |
|---|---|---|
| WebSocket | Bidirectional, low-latency, binary or high message rate | Server-to-client only, or infra cannot upgrade |
| SSE | Server-to-client only, text events, want built-in reconnect and HTTP semantics | You need client messages in the same channel, binary, or many HTTP/1.1 tabs |
| Long-poll | Legacy proxies, rare events, simplest fallback | Scale is high or latency must be low |
| WebRTC data channel | Peer-to-peer, media-adjacent, very low latency | You need a server-authoritative room model |
| Managed provider | You want presence, scale and delivery handled | You need full control, self-host, or strict data residency |

### Child selection

All three children are independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `realtime-websockets` | The socket is the transport: handshake, upgrade, proxy, heartbeat, reconnect, backpressure, pub/sub scaling. | The client only receives events over plain HTTP. | `realtime-sse` |
| `realtime-sse` | One-way streaming over HTTP: event IDs, `Last-Event-ID`, retry, proxy buffering, connection limits. | Client and server both push messages. | `realtime-websockets` |
| `realtime-synchronization` | Shared state: presence, optimistic updates, conflict resolution, ordering, resumable state, multi-device. | The stream is fire-and-forget notifications. | The transport child |

### Cross-domain selection

- `api-design`, `api-design-rest`, `api-design-versioning` when the event or subscription contract is consumed outside the app or must evolve compatibly.
- `authentication`, `authentication-authorization`, `authentication-sessions` when identity, token lifetime, logout or room authorization policy is the question; keep only the enforcement point here.
- `devops`, `devops-deployment`, `devops-infrastructure` when ingress, upgrade support, autoscaling, timeouts or rollout shape the design.
- `backend-http-api` for the plain HTTP endpoints that accompany a stream; `observability-metrics` for connection and lag telemetry; `testing-load` for load evidence.

## Correctness, security and operations

- **Authorize before subscribe, and again per action.** A handshake identity is not room access. Check membership where the data is read, and re-check on long-lived connections after logout or role change.
- **Treat connection state as shared state.** In-memory rooms, presence and rate limits break on the second replica. Move them to a backplane or store before scaling out.
- **Define delivery, don't assume it.** At-least-once plus idempotent apply is the safe default. Exactly-once is an effect you engineer with keys, not a network guarantee.
- **Order per key.** Global order is expensive; order per room, conversation or entity, and carry a sequence number the client can use to detect gaps.
- **Bound every queue.** Slow consumers must be coalesced, dropped with a signal, or disconnected; never grow memory without limit.
- **Heartbeat and expire.** Ping or comment frames keep middleboxes awake; TTL clears presence ghosts.
- **Secure the origin and the transport.** Use `wss`/HTTPS, validate `Origin` against an allowlist, and never put long-lived tokens in URLs that land in logs.
- **Version-dependent advice.** Browser, proxy, runtime and library defaults change. Name the version and the command that reveals it; never present one stack's behavior as universal.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Works locally, splits in prod | Two replicas, each with its own rooms | Add a pub/sub backplane or managed broker; test with two instances |
| Updates silently stop | No heartbeat; proxy closed the idle socket | App heartbeat below the shortest idle timeout; reconnect with backoff |
| Auth only at connect | Logged-out user still receives events | Re-validate session; close on logout or expiry |
| Duplicate or reordered events | No sequence number or dedupe key | Add per-key ordering and idempotent apply; replay from a cursor |
| Memory grows under load | Unbounded per-client send queue | Bound the queue; coalesce, drop or disconnect slow consumers |
| Reconnect storm | Many clients retry at once after a deploy | Exponential backoff with jitter and a cap |
| Connection-limit exhaustion | Many SSE streams over HTTP/1.1 | Use HTTP/2, share one stream per origin, or switch transport |
| Presence ghosts | TTL never expires the entry | Heartbeat plus TTL; clear on disconnect |

The cross-cutting catalogue is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
node --version
pnpm exec tsc --noEmit
pnpm test
pnpm build
```

Add task-specific evidence:

- a reconnect test: kill the connection and confirm resume without gap or duplicate;
- a two-replica test: publish on node A, receive on node B;
- an auth test: after logout or role change, the socket stops receiving private events;
- a load run with connection count, message rate, memory and delivery lag in the same environment;
- a proxy test showing the stream is not buffered and survives the idle timeout.

Complete when the transport, scaling layer and auth model are recorded with evidence; push-versus-poll is decided; fan-out and delivery guarantees are stated; each selected child and cross-domain skill has a named owner; concerns deliberately left out are stated with a reason; each change has one measurable acceptance check; checks that ran are reported with results and unrun checks are labeled; residual risk and the next check are listed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `realtime-websockets`, `realtime-sse`, `realtime-synchronization` — select with the table above.
- `api-design`, `api-design-rest`, `api-design-versioning`, `api-design-webhooks` — event and subscription contracts.
- `authentication`, `authentication-authorization`, `authentication-sessions` — identity, policy and connection lifetime.
- `devops`, `devops-deployment`, `devops-infrastructure` — ingress, upgrade support, scaling and rollout.
- `backend`, `backend-http-api`, `backend-resilience` — the HTTP side and failure budgets.
- `observability-metrics`, `testing-load`, `security-web-security` — telemetry, load evidence and origin/transport review.

## External recommendations

None. No verified entry in `catalog/external-skills.yaml` applies to realtime work, and no external skill is required, bundled or silently applied. Use official specifications and first-party guidance.

## Sources

- RFC 6455, *The WebSocket Protocol*, December 2011 (updated by RFC 7936, RFC 8307, RFC 8441). https://www.rfc-editor.org/rfc/rfc6455.html — accessed 2026-12-08.
- RFC 8441, *Bootstrapping WebSockets with HTTP/2*, September 2018. https://www.rfc-editor.org/rfc/rfc8441.html — accessed 2026-12-08.
- WHATWG, *HTML Standard — Server-sent events*, Living Standard, last updated 8 December 2026. https://html.spec.whatwg.org/multipage/server-sent-events.html — accessed 2026-12-08.
- WHATWG, *WebSockets Standard*, Living Standard, last updated 12 November 2026. https://websockets.spec.whatwg.org/ — accessed 2026-12-08.
- MDN, *WebSocket* and *EventSource* references. https://developer.mozilla.org/en-US/docs/Web/API/WebSocket and https://developer.mozilla.org/en-US/docs/Web/API/EventSource — accessed 2026-12-08.
- OWASP, *WebSocket Security Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Transport selection](references/transport-selection.md) | Comparing push, poll, WebSocket, SSE or long-poll against real constraints |
| [Fan-out and scaling](references/fan-out-and-scaling.md) | Choosing a topology, backplane, presence store or room model |
| [Failure modes](references/failure-modes.md) | A cross-layer symptom needs a cause, a detection signal and a rollback |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a claim |
