# Failure modes

State-related failures for replicated clients. Each entry: symptom, cause, detection, recovery.

## Lost update

- **Symptom:** two edits, one vanishes.
- **Cause:** last writer overwrote without a version check; no merge.
- **Detect:** concurrent-edit test with two clients; compare final state.
- **Recover:** compare-and-set on a version, field-level merge, or a CRDT; surface conflicts the user must resolve.

## Duplicate apply

- **Symptom:** a counter increments twice, a message appears twice, an email sends twice.
- **Cause:** at-least-once delivery with a non-idempotent reducer.
- **Detect:** deliver the same event twice; assert the state is unchanged.
- **Recover:** event IDs plus a bounded dedupe set; make the reducer idempotent; persist the set across restarts.

## Ordering inversion

- **Symptom:** an older value overwrites a newer one; a reply appears before its parent.
- **Cause:** no sequence or causal order; concurrent events applied in arrival order.
- **Detect:** deliver events shuffled; compare with in-order delivery.
- **Recover:** per-key sequence with a reorder buffer; causal delivery; or a commutative CRDT merge.

## Snapshot/delta gap

- **Symptom:** after resume, state is inconsistent or reverts.
- **Cause:** snapshot taken at a different point than the cursor; deltas dropped by retention; cursor advanced before apply.
- **Detect:** compare client checksum to server checksum after reconnect; watch for sequence jumps.
- **Recover:** atomic snapshot+cursor, bounded replay log, gap detection with snapshot fallback, advance cursor only after apply.

## Ghost presence

- **Symptom:** users shown online who left long ago.
- **Cause:** removal only on clean close; no TTL.
- **Detect:** kill the process without a close frame; watch the entry.
- **Recover:** heartbeat plus TTL; sweeper; clear on expiry.

## Presence flood

- **Symptom:** join/leave storms, CPU spikes, chat noise.
- **Cause:** flapping connections, no debounce, broadcast per event.
- **Detect:** count presence events per user per minute.
- **Recover:** debounce and hysteresis, batch updates, per-room aggregation.

## Optimistic divergence

- **Symptom:** the UI shows an edit that never becomes real, or flickers back.
- **Cause:** no ack/reject handling; stale snapshot overwrote a pending edit; overlay never cleared.
- **Detect:** force a rejection and a delayed snapshot; observe the UI.
- **Recover:** overlay with pending state, reconcile on ack, roll back on reject, never let stale snapshots win.

## Multi-device split

- **Symptom:** phone and laptop disagree; logout leaves another device authenticated.
- **Cause:** no per-user registry, no cross-device fan-out, session revocation incomplete.
- **Detect:** edit on A, observe B; log out on A, check B.
- **Recover:** user→connections registry, fan-out via the user room, session-scoped revocation.

## Unbounded memory

- **Symptom:** process OOM under slow clients.
- **Cause:** per-client queue without a bound; full history retained.
- **Detect:** slow-reader load test; track queue bytes and heap.
- **Recover:** bound by bytes, coalesce, drop with resync, or disconnect; compact history.

## Unauthorized merge

- **Symptom:** a client injects edits into another tenant's document.
- **Cause:** client-claimed IDs trusted; authorization only at subscribe.
- **Detect:** replay a captured update with another account's identifiers.
- **Recover:** authorize each event server-side against the authenticated identity and resource; scope keys by tenant.

## Clock skew

- **Symptom:** last-write-wins picks the wrong winner; TTL expires early or late.
- **Cause:** wall clock across machines; clock jumps.
- **Detect:** log timestamps from multiple nodes; compare with a logical sequence.
- **Recover:** server sequence or logical clock for ordering; monotonic time for TTL.

## Reporting

Say what was reproduced, what was inferred and what could not be tested. Convergence that was not exercised is a hypothesis, not a result.
