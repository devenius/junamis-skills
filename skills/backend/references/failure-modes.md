# Backend cross-boundary failure modes

## When to load this reference

Load when a backend symptom spans more than one layer — a write that succeeds halfway, a retry that multiplies load, a pool that starves under peak, a deploy that leaves two versions running — and you need the cause, a detection query, the recovery order and the proof that the fix holds. Single-layer failures belong to the owning child.

## Triage order

1. **Confirm the deployed version and topology.** Most "impossible" backend failures are a version skew, a second replica or a process-local cache.
2. **Find the first failing boundary.** Read the logs and traces from the edge inward; do not start with the query.
3. **Separate correctness from capacity.** A duplicate write is not a performance problem, and a slow query is not fixed by a retry.
4. **Stabilize before repairing.** Disable the retry, drain the queue, or roll back the deploy before editing the cause.
5. **Prove with the failure path.** The test must reproduce the duplicate, the timeout or the partial write, not only the happy path.

## Failure catalogue

| Failure | Symptom | Likely cause | Detection | Recovery | Proof |
|---|---|---|---|---|---|
| Dual write | Row exists but no event was published, or an event exists for a missing row | Database commit and broker publish are separate operations | Compare row counts with outbox or event counts for a time window | Add a transactional outbox or compensate; make the consumer idempotent | Kill the publisher after commit; replay delivers exactly one effect |
| Retry amplification | Error rate and retry rate rise together; latency and queue depth climb | Retries on every error, no budget, no jitter, retries at several layers | Sum retry attempts per request; compare ingress rate with dependency rate | Classify retryable errors; cap attempts and budget; add jitter; move retries to one layer | Inject a 10% dependency failure; total load stays within budget |
| Pool exhaustion | Requests wait on connection acquisition; pool wait dominates latency | Transactions held across network calls; pool larger than the database limit; no acquire timeout | Sample `pg_stat_activity` and pool wait metrics at peak | Bound concurrency, shorten transactions, size pool to database limit, set acquire timeout | Hold peak concurrency; wait stays under deadline and requests fail fast |
| Non-idempotent consumer | Redelivery charges, emails or decrements twice | At-least-once delivery with no dedupe key or state guard | Count effects per message ID; replay one message | Add a dedupe key or conditional state transition; store the result | Deliver twice; one effect and a stable response |
| Lost job on shutdown | Work accepted but never completed during a deploy | Consumer acknowledges before completion, or no drain | Compare enqueued and completed counts across a deploy window | Acknowledge after commit; add a drain period and visibility timeout | Deploy under load; no message is lost or stuck |
| Partial deploy | Two versions disagree on a payload or schema | Additive migration not used; consumers and producers ship together | Group errors by build ID or version header | Expand/contract: add compatible field, dual-read, then remove old path | Old and new versions run together against one schema |
| Readiness restart loop | Restarts while an optional dependency is down | Liveness includes database, cache or broker | Compare restart events with dependency health | Liveness checks process only; readiness checks required dependencies | Stop the optional dependency; the process stays up but unready |
| Configuration drift | Behavior differs by environment with no code change | Defaults mask a missing key; secret from a stale mount; different pool size | Diff resolved configuration with secrets redacted | Validate the schema at startup and fail on missing or invalid keys | Start with the key absent; non-zero exit names the key, not the value |
| Cache identity leak | One tenant sees another tenant's data intermittently | Cache key omits tenant, user or locale; cache shared across authorization scopes | Log key inputs; request the same URL as two identities | Add identity to the key or make the response uncacheable; purge affected keys | Two identities receive their own data after a write |
| Clock and timezone skew | Expiry, scheduling or idempotency windows behave differently by host | Local time used instead of UTC; clock drift | Compare timestamps from two replicas | Store UTC instants; use a monotonic clock for durations; allow a replay window | Two replicas agree on expiry at the boundary |
| Migration lock | Deploy hangs or requests time out during migration | Long table rewrite or lock held while traffic runs | Inspect migration logs and lock waits | Use a concurrent or expand/contract migration; run in a controlled window | Migration completes under load with lock wait below threshold |
| Ambiguous write | Client retries because the response was lost; server may have committed | No idempotency record; timeout after commit | Compare request IDs with stored effects | Store the idempotency key and result; replay the stored response | Drop the response after commit; retry returns the same result |

## Detection queries

Adapt identifiers to the schema; run read-only queries first.

```sql
-- Duplicate effects for one idempotency key
SELECT key, count(*) FROM idempotency_records GROUP BY key HAVING count(*) > 1;

-- Outbox rows that never published
SELECT count(*) FROM outbox WHERE published_at IS NULL AND created_at < now() - interval '15 minutes';

-- Active sessions and wait events during pool pressure
SELECT state, wait_event_type, count(*)
FROM pg_stat_activity
WHERE datname = current_database()
GROUP BY state, wait_event_type;
```

For queues, compare produced, consumed and dead-lettered counts per message ID. For caches, log the key inputs rather than the payload. Never paste secrets, tokens or personal data into an incident note.

## Recovery order

1. **Stop the harm.** Disable the retry loop, pause the consumer, revoke the credential or roll back the deploy.
2. **Preserve evidence.** Keep logs, queue metadata and the affected key range before purging or replaying.
3. **Bound the blast radius.** Identify affected users, tenants, message IDs and the time window.
4. **Repair the boundary.** Add the outbox, the dedupe key, the timeout or the missing readiness split at the layer that owns it.
5. **Replay deliberately.** Replay only after the consumer is idempotent and the replay set is bounded.
6. **Verify with a negative test.** Force the dependency failure or duplicate delivery and assert one effect.
7. **Record.** Note version, topology, root cause, evidence, rollback and the guard that prevents recurrence.

## Stop conditions

Stop and report rather than guessing when:

- the deployed version or replica count is unknown and the symptom depends on process state;
- the database or broker does not expose the counts needed to prove the duplicate;
- a replay would touch payments, inventory or email without an approved window and a dedupe key;
- a migration requires downtime that has not been approved;
- credentials, backups or a rollback path are unavailable for a destructive repair;
- the only evidence is a local single-process run while the failure is production-only.

## Reporting a blocked result

State what was observed, what is missing, which decision it blocks, the safest temporary posture and the smallest next step. Example: "Blocked on queue semantics: with at-least-once delivery and no dedupe store, replaying the dead-letter set would double-charge. Temporary posture: keep the dead-letter queue paused. Next step: confirm the idempotency key and retention window."

## Sources

- The Twelve-Factor App, *Backing Services*, *Disposability* and *Logs*, last updated 2017. Accessed 2026-12-07.
- Google SRE, *Site Reliability Engineering*, O'Reilly, 2017 — "Handling Overload" and "Addressing Cascading Failures". Accessed 2026-12-07.
- Google SRE, *Site Reliability Workbook*, O'Reilly, 2018 — canarying and rollback practice. Accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022 — idempotent methods and 503 semantics. Accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012 — 429 and `Retry-After`. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30 — authorization and data-protection verification. Accessed 2026-12-07.
- PostgreSQL 19 documentation, *Connections and Authentication*, *Transaction Isolation* and *Explicit Locking*, published 2026-11-19. Accessed 2026-12-07.
- Node.js v26.14.0 documentation, *Process* — signals, exit codes and graceful shutdown. Accessed 2026-12-07.
