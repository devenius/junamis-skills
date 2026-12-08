---
name: realtime-synchronization
description: "Use when multiple clients share mutable state over a realtime transport: ordering and versioning, duplicate handling and idempotent apply, presence with TTL, optimistic updates and rollback, conflict resolution (last-write-wins, operational transformation or CRDTs), resumable state via snapshots and cursors, backpressure, and multi-device consistency. Focuses on convergence and correctness, leaving the transport to realtime-websockets or realtime-sse."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: realtime
  category: product-integrations
  kind: capability
---

# Realtime synchronization

## Purpose and activation

Keep replicated client state correct when messages can be delayed, duplicated, reordered or lost. A transport only moves bytes; this skill decides what those bytes mean. The goal is a stated consistency model that the product actually needs, an apply function that is idempotent and order-aware, a presence model that expires, and a resume path that neither gaps nor reverts.

Activate when:

- multiple clients or devices edit or observe the same state;
- events can arrive out of order or twice after a reconnect;
- you need presence, cursors or "who is here";
- an optimistic UI must roll back or reconcile with the server;
- concurrent edits need a merge policy;
- a client resumes after being offline and must catch up;
- you need to decide between server-authoritative state, OT or CRDTs;
- a slow consumer or unbounded buffer threatens the process.

## When not to use

- **Transport mechanics**: use `realtime-websockets` or `realtime-sse`.
- **Broad transport or topology choice**: use `realtime`.
- **Database transactions and isolation**: use `database-transactions`.
- **API contract for the sync endpoint**: use `api-design` and `api-design-rest`.
- **Identity and authorization policy**: use `authentication` and `authentication-authorization`.
- **Offline storage and client caching mechanics**: use `frontend-state` or the detected storage skill.
- **A single-user, fire-and-forget notification feed**: no synchronization model is needed.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Shared state | What is edited, who owns it, how large, how often it changes. |
| Consistency need | Must a client read its own write? Is eventual convergence enough? Is a total order required? |
| Authority | Server-authoritative, client-authoritative, or peer-to-peer. |
| Ordering | Sequence per room/entity, Lamport clock, vector clock, server timestamp. |
| Delivery | At-most vs at-least once, replay window, dedupe key, cursor. |
| Conflict policy | Last-write-wins, field merge, OT, CRDT, manual resolution. |
| Presence | What is shown, TTL, heartbeat, privacy, expected churn. |
| Optimistic UI | Which actions apply locally first, how rollback works, how errors surface. |
| Resume | Snapshot source, cursor, retention, gap detection. |
| Multi-device | Device/session registry, fan-out, ordering across devices, logout. |
| Backpressure | Per-client queue bound, coalescing, drop policy. |
| Verification | Convergence test, duplicate test, resume test, presence expiry, multi-device test. |

## Workflow

1. **State the consistency model.** Choose the weakest that satisfies the product: snapshot polling, eventual convergence, read-your-writes, monotonic reads, or total order. Write it down; "consistent" is not a requirement.
2. **Choose the authority.** Server-authoritative is simplest for correctness and trust. Client-authoritative needs conflict resolution. Peer-to-peer needs both plus identity.
3. **Define versions.** A monotonic server sequence per stream or entity, plus an entity version or vector for merge. Never compare wall-clock timestamps across machines for ordering.
4. **Make apply idempotent.** Every event carries an ID; the client keeps a dedupe window and applies each ID once. This turns at-least-once delivery into an exactly-once effect.
5. **Handle order.** Buffer out-of-order events by sequence, or make the state a join-semilattice that tolerates any order (CRDT). Detect gaps and request a snapshot.
6. **Pick a conflict policy.** Last-write-wins for low-stakes fields, field-level merge, OT for text with a central server, or CRDTs for decentralized convergence. State the tradeoffs.
7. **Model presence.** Heartbeat, TTL, debounce, store with expiry, and clear on disconnect and expiry.
8. **Design optimistic updates.** Apply locally, tag with a client ID, reconcile on ack, roll back on rejection, and never let a stale snapshot overwrite a newer local edit.
9. **Design resume.** Snapshot plus cursor, bounded retention, gap detection, and a documented fallback when the cursor is too old.
10. **Handle multi-device.** Register each connection per user, fan out to all, merge per device, and make logout revoke all.
11. **Bound backpressure.** Coalesce deltas, cap queues, drop with resync, or disconnect.
12. **Verify convergence.** Two clients, concurrent edits, forced duplicates, a dropped connection, and a slow consumer. Assert the final states match.

### Conflict policy options

| Policy | Use when | Cost |
|---|---|---|
| Server last-write-wins | Low-stakes fields, single writer per field | Silent overwrite; needs a tie-break |
| Version check (reject stale) | Users must see conflicts | Retry or manual resolution |
| Field-level merge | Independent fields change concurrently | Per-field metadata |
| Operational transformation | Central server, text or structured edits, intent preservation | Complex transform functions and a server order |
| CRDT | Offline or peer-to-peer, eventual convergence | Metadata growth, limited invariants, library maturity |

State which policy applies to which data, and what happens to a rejected edit: retry, merge, or show the user.

## Correctness, security and operations

- **Convergence is not correctness.** Two replicas can converge to the same wrong value. Pair CRDT/OT with invariants and authorization checks.
- **Order by causal or server sequence.** Wall clocks skew; use sequence numbers, Lamport timestamps or vector clocks. A "last write" needs a defined tie-break.
- **Idempotency is mandatory.** Retries and replay are normal. Dedupe by event ID inside a bounded window, and keep the window longer than the replay retention.
- **Never trust client versions for authorization.** A client can claim any version; validate membership and permissions server-side.
- **Presence is not identity.** Presence is ephemeral and spoofable unless tied to an authenticated connection.
- **Optimistic state can leak.** Do not show data the user is not authorized to see, even briefly.
- **Snapshot consistency.** A snapshot must correspond to a cursor; otherwise deltas applied after it gap or duplicate.
- **Clock and TTL discipline.** Use monotonic time for TTL where available; handle clock jumps.
- **Version-dependent.** Client storage, CRDT library versions and runtime behavior differ; record the actual versions.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Lost update | Two edits, one disappears | Version check or merge; server rejects stale writes |
| Duplicate apply | Same event counted twice | Dedupe by ID; idempotent reducer |
| Ordering inversion | Older event applied after newer | Sequence buffer; causal ordering; CRDT join |
| Ghost presence | Entry never expires | TTL + heartbeat; clear on expiry |
| Presence flood | Join/leave storm on flaky network | Debounce; batch; hysteresis |
| Optimistic divergence | Local edit never reconciles | Ack with server version; rollback on reject |
| Snapshot/delta gap | Client state inconsistent after resume | Cursor tied to snapshot; gap detection |
| Multi-device split | Device A and B disagree | Per-user fan-out; merge; conflict policy |
| Unbounded memory | Slow consumer queue grows | Bound, coalesce, drop with resync, disconnect |
| Unauthorized merge | Client pushes edits to another tenant | Server-side authorization per event |
| Clock skew | LWW picks the wrong winner | Server sequence or logical clock |

Deeper analysis is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Convergence and safety are tested, not asserted.

- **Convergence:** two clients make concurrent edits; after quiescence, states are equal and satisfy the invariant.
- **Idempotency:** deliver the same event twice; state is unchanged the second time.
- **Ordering:** deliver events out of order; the client converges or detects a gap.
- **Resume:** disconnect, edit elsewhere, reconnect; no gap and no duplicate.
- **Presence:** kill a client without a close; the entry expires within TTL.
- **Multi-device:** edit on device A, observe on B; log out on A, B stops receiving.
- **Backpressure:** a slow client does not grow memory without bound.
- **Authorization:** a client cannot subscribe to or push into another tenant's state.

```bash
node --version
pnpm test
# plus the project's property/integration tests for the sync reducer
```

Complete when the consistency model is stated, versioning and dedupe are defined, the conflict policy is justified, presence expires, optimistic updates reconcile, resume is bounded, multi-device is handled, and each claim is backed by a test that ran or is labeled unrun.

## Related first-party skills

- `realtime` — family entry for transport and topology.
- `realtime-websockets`, `realtime-sse` — the transport carrying the events.
- `database-transactions` — isolation and atomic apply on the server.
- `frontend-state`, `frontend-data-fetching` — client cache and optimistic state.
- `api-design`, `api-design-rest` — the sync and snapshot contract.
- `authentication-authorization`, `authentication-sessions` — identity and revocation.
- `testing-property`, `testing-integration` — convergence and delivery tests.
- `observability-metrics` — lag, divergence and queue depth.

## External recommendations

None. No verified entry in `catalog/external-skills.yaml` applies to realtime synchronization. Use the primary literature and the implementation's own documentation.

## Sources

- Shapiro, Preguiça, Baquero, Zawirski, *Conflict-free Replicated Data Types*, INRIA RR-7687 v2, 2011. https://inria.hal.science/inria-00609399 — accessed 2026-12-08.
- Ellis and Gibbs, *Concurrency control in groupware systems*, ACM SIGMOD Record, 1989. https://doi.org/10.1145/66926.66963 — accessed 2026-12-08.
- WHATWG, *HTML Standard — Server-sent events*, Living Standard, last updated 2026-12-08 (resume semantics). https://html.spec.whatwg.org/multipage/server-sent-events.html — accessed 2026-12-08.
- WHATWG, *WebSockets Standard*, Living Standard, last updated 2026-11-12. https://websockets.spec.whatwg.org/ — accessed 2026-12-08.
- OWASP, *WebSocket Security Cheat Sheet* (per-message authorization). https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Consistency model](references/consistency-model.md) | Choosing authority, versioning, ordering, dedupe, conflict policy or resume semantics |
| [Presence and multi-device](references/presence-and-multi-device.md) | Designing presence, optimistic UI, device fan-out or revocation |
| [Failure modes](references/failure-modes.md) | State diverges, duplicates apply, presence ghosts or memory grows |
| [Sources](references/sources.md) | Checking the exact paper, edition or date behind a claim |
