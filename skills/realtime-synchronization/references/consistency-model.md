# Consistency model

Pick the weakest model the product accepts, then design to it. "Consistent" is not a requirement; a named model is.

## Vocabulary

| Model | Guarantee | Typical use |
|---|---|---|
| Eventual convergence | Replicas converge when updates stop | Presence, counters, collaborative docs |
| Monotonic reads | A client never goes backward in time | Feeds, activity lists |
| Read-your-writes | A client sees its own accepted write | Forms, settings after save |
| Causal consistency | Cause before effect | Chat, comments with replies |
| Total order | One global order | Auctions, ledgers, conflict-free server authority |

State which applies to which screen or entity. Different data in one app can use different models.

## Authority

- **Server-authoritative:** the server holds the truth, orders writes, validates authorization. Simplest to make correct. Clients render server state plus optimistic overlays.
- **Client-authoritative:** clients own pieces of state; the server relays and persists. Needs conflict resolution and abuse controls.
- **Peer-to-peer:** both, plus identity and trust. Hardest; use a proven CRDT and still authenticate.

Prefer server authority unless offline or peer collaboration genuinely requires otherwise.

## Versioning

- **Server sequence:** a monotonic integer per stream or entity, assigned on commit. Cheap, total order per scope, ideal for resume.
- **Entity version:** increments per record; enables compare-and-set ("reject if version != 5").
- **Lamport timestamp:** a logical counter advanced on send and max-merged on receive. Captures causality without wall clocks.
- **Vector clock:** per-replica counters; detects concurrency versus causality, but grows with replica count.
- **Hybrid logical clock:** physical time plus a logical component; common in databases.

Never order concurrent edits by wall-clock time alone: clocks skew and can move backward. If you use a timestamp for last-write-wins, define the tie-break (for example replica ID) and the clock source.

## Idempotent apply

An event is applied at most once in effect, even if delivered many times.

```
function apply(state, event) {
  if (seen.has(event.id)) return state;   // bounded dedupe window
  const next = reduce(state, event);
  seen.add(event.id);
  return next;
}
```

Requirements:

- a unique, stable event ID (server-assigned is safest);
- a dedupe window at least as long as the replay retention;
- a reducer that does not depend on hidden mutable state;
- persistence of the dedupe set if the client restarts.

At-least-once delivery plus idempotent apply is the practical route to "exactly once".

## Ordering

- Include a sequence (per room or entity) in every event.
- The client tracks the highest contiguous sequence applied and buffers higher ones briefly.
- On a gap that does not fill, request a snapshot instead of applying an inconsistent tail.
- CRDTs tolerate any order by making merge commutative, associative and idempotent; that removes ordering from the correctness argument but not from the user experience.

## Conflict resolution

- **Last-write-wins:** simple, lossy. Acceptable for preferences or presence; dangerous for overlapping text.
- **Compare-and-set:** reject stale writes; the user retries or merges.
- **Field-level merge:** per-field versions reduce false conflicts.
- **Operational transformation:** transform concurrent operations against each other; requires a central order and correct transform functions. Classic reference: Ellis and Gibbs (1989).
- **CRDTs:** state- or operation-based structures with a lattice merge. Reference: Shapiro et al. (2011). They converge but can grow metadata and cannot enforce arbitrary invariants without coordination.

Pair any automatic merge with validated invariants (for example, an account balance cannot go negative) enforced on the server.

## Resumable state

A client that was offline must catch up without a gap or a revert.

1. On first connect, fetch a **snapshot** at cursor `C`.
2. Subscribe to deltas after `C`.
3. Keep a bounded log of deltas from `C`.
4. On reconnect with cursor `K`: if `K` is still in the log, replay `K+1..`; otherwise send a fresh snapshot.
5. The client detects gaps and requests a snapshot rather than guessing.

Snapshot and cursor must be atomic: read both from the same consistent point, or version the snapshot and discard older deltas.
