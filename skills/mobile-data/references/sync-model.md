# Sync model

Decide the data contract before the library. This file gives the decision tables.

## Per-entity worksheet

| Question | Answer (fill per entity) |
|---|---|
| Who writes it? | |
| Offline create/update/delete required? | |
| Size and growth? | |
| Sensitivity? | |
| Conflict tolerance? | |
| What does "saved" mean to the user? | |
| Source of truth? | |

## Source-of-truth choice

| Model | Saved means | Good for | Cost |
|---|---|---|---|
| Server-authoritative | Server acknowledged | Payments, inventory, permissions, bookings | Must not lie offline; show pending or block |
| Local-first | Durable on device | Notes, drafts, personal tasks, field data | Sync, conflicts, migrations |
| Hybrid (per operation) | Depends on operation | Most products | Must document each operation's promise |

Do not make the whole app local-first by default. A read-only catalog can be a cache; a money movement needs server authority and explicit confirmation.

## Outbox design

A durable mutation queue:

```
outbox(id, account_id, entity_type, entity_id, operation, payload,
       idempotency_key, created_at, attempts, next_attempt_at, state, error)
```

Rules:

- **Write the outbox row and the local change in one transaction** before showing success.
- **Idempotency:** a client-generated key (UUID) is sent with the request; the server deduplicates on it. Without server support, a retry can duplicate.
- **Ordering:** serialize per entity; allow parallelism across entities.
- **Dependencies:** if a create must precede an update, resolve the server ID first or send a single composite operation.
- **Bounds:** cap count and age; when exceeded, stop accepting new offline writes or prompt the user, never silently drop.
- **Account isolation:** key by account; wipe or park on logout.
- **States:** pending → syncing → synced | failed | conflict. Surface all non-synced states.

## Retry classes

| Error | Retry? | Behavior |
|---|---|---|
| Network timeout / no connectivity | Yes | Backoff with jitter, global budget |
| 5xx / 429 | Yes | Respect `Retry-After`; cap attempts |
| 401 / expired session | After refresh | Single-flight refresh; then retry once |
| 403 / forbidden | No | Mark failed; require user action |
| 400 / 422 validation | No | Mark failed; show field error |
| Conflict (409/412) | No | Enter conflict resolution |

Backoff: exponential with jitter, a maximum delay and a deadline. One global concurrency limit prevents a reconnect storm.

## Conflict policies

| Policy | Use | Risk |
|---|---|---|
| Last-write-wins (server timestamp) | Low-value fields | Silent loss |
| Version / ETag precondition | Records with real edits | Must surface the conflict |
| Field-level merge | Different fields edited | Needs a base version |
| Server-side resolution | Complex domain rules | Client must show outcome |
| Tombstones / change tokens | Deletions | Must carry deletes, not only upserts |

Choose per entity, document it, and give the user a resolution path when the policy cannot decide.

## Sync strategy

| Strategy | Use | Watch |
|---|---|---|
| Pull on demand | Short offline gaps | Stale or empty cache on long gaps |
| Push with change tokens | Long offline periods, relational data | Server must support tokens; conflict versioning |
| Hybrid | Mixed data | More code paths to test |

Initial sync: page with stable cursors, persist a change token, then apply deltas. Carry deletions. Throttle many devices reconnecting at once.

## Logout and account switch

- Cancel in-flight requests for the old account.
- Wipe or park the cache and outbox; never let account B read A's data.
- Reset navigation and query caches.
- If unsynced writes exist, warn before logout; never silently discard.

## Observability

Emit queue depth, oldest item age, sync failure rate, conflict count and cache hit ratio. Never log payloads containing personal data; log operation IDs and entity types instead.
