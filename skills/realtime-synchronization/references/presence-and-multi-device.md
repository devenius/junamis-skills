# Presence and multi-device

## Presence

Presence answers "who is here, and what are they doing" with data that is allowed to be slightly wrong and must expire.

Design:

- **Identity:** the authenticated user, not a client-supplied claim. Optionally include device and tab.
- **Heartbeat:** refresh on an interval shorter than the TTL (for example 30s heartbeat, 90s TTL).
- **Expiry:** remove on TTL, not only on a clean close, because crashes and network partitions send no close frame.
- **Storage:** a TTL-capable store (Redis with expiry, in-memory with a sweeper, or the backplane's ephemeral channel). Presence is not a durable database row.
- **Debounce:** a flaky network can flap join/leave; require stability before broadcasting, and coalesce bursts.
- **Payload:** keep it small (status, cursor, last activity). Large presence payloads multiply across rooms.
- **Privacy:** presence reveals activity; scope it to the tenant/room and allow invisible modes where needed.
- **Authorization:** subscribing to presence is a data access; check membership like any other event.

Common failures: ghost entries after a crash, a thundering herd when a service restarts and everyone rejoins, and presence that shows a user "online" forever because only clean closes were handled.

## Optimistic updates

Apply the change locally before the server acknowledges it, then reconcile.

A safe sequence:

1. Generate a client operation id and apply it to a local overlay with `pending` status.
2. Send it with the id and the base version.
3. Server validates authorization, version and invariants.
4. On success, return the authoritative entity and version; replace the overlay.
5. On conflict or rejection, roll back the overlay and show the server state plus an explanation.
6. On timeout, keep it pending or roll back per product choice, and retry idempotently with the same id.

Rules:

- Never let a stale server snapshot overwrite a newer local pending edit.
- Do not display data the user is not authorized to see, even briefly.
- Keep overlays bounded; a long offline queue needs merging, not unbounded replay.
- Make the reducer deterministic so replay yields the same state.

## Multi-device consistency

One user, several connections: phone, laptop, tabs.

- **Registry:** `user → set(connection)` so presence and targeted delivery are correct.
- **Fan-out:** a write on one device should reach the others (including the originating one for confirmation) via the user's room or a per-user stream.
- **Ordering across devices:** the server sequence is the shared order; each device applies it like any client.
- **Logout and revocation:** closing one device must not silently leave another authenticated; revoke the session and close all connections for that session, or scope per device and revoke precisely.
- **Duplicate tabs:** share one connection where possible; otherwise dedupe applies across tabs too.
- **Offline device:** resume from its cursor; snapshot if too old.
- **Conflict:** two devices edit the same field offline; the chosen policy (LWW, CAS, merge) decides, and the loser must see why.

## Backpressure

Synchronization sources can outrun a client.

- Coalesce deltas per entity when only the latest matters.
- Keep an ordered log when every delta matters; drop with a `resync` marker when it does not.
- Bound per-client queues by bytes; on overflow, send a snapshot-and-reset or close the connection.
- Measure queue depth, drops and lag; an invisible drop is a correctness bug.

## Testing

- Two clients, concurrent edits: converge to identical state satisfying the invariant.
- Deliver duplicates: applied once.
- Reorder: converge or detect a gap.
- Kill a client: presence expires within TTL and a device registry entry is removed.
- Log out on one device: others for that session stop receiving.
- Slow consumer: bounded memory and an explicit drop/resync.
- Unauthorized client: cannot subscribe or push cross-tenant.
