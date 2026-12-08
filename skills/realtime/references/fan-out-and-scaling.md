# Fan-out and scaling

Fan-out is how one produced event reaches the right connected clients. It is the part most demos get wrong, because a single process hides every distributed problem.

## Topology ladder

Move down only when the previous rung is insufficient.

1. **Single process, in-memory rooms.** Fine for development and one replica. Document that it breaks on the second instance.
2. **Sticky routing.** A client is pinned to one node. Reduces cross-node fan-out but does not survive node loss and complicates deploys; not a design by itself.
3. **Pub/sub backplane.** Each node subscribes to the topics it serves; a publish reaches all subscribers. Redis, NATS, Postgres `LISTEN/NOTIFY`, or a broker. Nodes stay stateless enough to restart.
4. **Dedicated broker or stream.** Durable retention, replay, consumer groups, ordering per partition. Use when you need history or resume, not just live delivery.
5. **Managed realtime service.** Offload connection handling and presence. Check residency, auth, export and exit cost.

## Room model

- **Granularity:** one room per tenant, conversation, document, board or entity. Too coarse broadcasts data users should not see; too fine multiplies subscriptions.
- **Authorization:** decide membership at subscribe time from the authenticated identity, then re-check on every pushed event or on a bounded interval. A room name is not a capability.
- **Fan-out width:** a room with many members and a high event rate multiplies messages. Compute `events/s × members` and compare to the connection budget.
- **Multi-device:** one user may hold several connections; model a user → connections set so presence and targeted delivery stay correct.

## Backpressure

Every hop that can queue must be bounded: kernel socket, runtime send buffer, per-connection app queue, per-room broadcast queue, backplane.

- **Coalesce** deltas for the same entity when only the latest state matters.
- **Drop with a signal** (a `resync` or gap marker) when the client can recover from a snapshot.
- **Disconnect** slow consumers when neither is safe, with a close code and reason.
- **Measure** queue depth and drops; an invisible drop is a correctness bug.

## Presence

Presence is ephemeral state with a timeout, not a database row.

- Heartbeat on an interval shorter than the TTL; refresh the entry.
- Expire on TTL, not only on a clean close, because crashes do not send a close frame.
- Store in the backplane or a fast store with TTL support.
- Debounce joins and leaves; a flapping network should not flood the room.
- Separate "online" from "actively editing" if the product needs both.

## Connection budget

- Each connection costs a file descriptor, buffers and app state. Raise OS limits deliberately and account for TLS overhead.
- Terminate TLS at the edge; know the idle timeout of every proxy and load balancer in the path.
- Horizontal scale multiplies backplane traffic; size the backplane, not just the app nodes.
- Plan for reconnect storms after a deploy: backoff with jitter, a cap, and capacity for the herd.

## Multi-region

Ordering and presence get harder across regions. Prefer a single authoritative region per room, replicate reads, and state the consistency the product actually needs. Do not promise global total order without a global sequencer.

## Load evidence

Before claiming scale, run a scenario that opens many connections, publishes at the expected rate, holds slow consumers, and measures delivery lag, memory, CPU and drops. Record the environment and the numbers; never cite an unmeasured benchmark.
