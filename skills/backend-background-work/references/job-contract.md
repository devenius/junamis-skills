# Job contract and state machine

## When to load this reference

Load when you are defining a new asynchronous job, auditing an existing one, deriving an idempotency key, choosing a durable job record, or designing the transactional handoff between a business commit and enqueue.

## The contract is the unit of design

A job is a named unit of work with an owner, an input schema, a stable identity, bounded execution and an observable terminal outcome. "Send an email in the background" is not a contract. The table below is the minimum record. Adapt names to the project; do not omit the columns.

| Field | Meaning | Required decision |
|---|---|---|
| `job_id` | Internal execution identity, unique per attempt lineage | Generated durably; never reused for a different payload |
| `job_type` | Stable name plus payload schema version | Versioned; old workers ignore unknown optional fields |
| `dedupe_key` | Business-derived identity used to suppress duplicates | Derivation documented; unique constraint or ledger |
| `payload` | Validated input, bounded in size | Schema validated at enqueue and at consume |
| `state` | Current state in the machine below | Written by exactly one owner per transition |
| `attempt` | Delivery or execution attempt count | Incremented on claim, persisted |
| `available_at` | Earliest next execution time | Used for backoff and delayed work |
| `lease_until` | Claim expiry for the current worker | Set from measured duration plus heartbeat |
| `last_error` | Classified error and trace ID | Redacted; retained for triage |
| `created_at`, `updated_at` | Audit timestamps | UTC, monotonic where ordering matters |
| `owner` | Team or service accountable for failure | Named, not a person's inbox |

Do not store secrets, full tokens or unnecessary personal data in the payload. Store a reference and resolve it at execution time under the worker's own authorization.

## State machine

| From | To | Writer | Durable requirement |
|---|---|---|---|
| — | `queued` | Producer, in the business transaction or outbox | Payload and dedupe key committed atomically with the business row |
| `queued` | `leased` | Claiming worker | Compare-and-set on state and `available_at`; lease set |
| `leased` | `running` | Claiming worker | Optional, but makes stalled detection unambiguous |
| `running` | `succeeded` | Worker | Terminal outcome and side-effect record committed before acknowledgement |
| `running` | `failed_retryable` | Worker | Attempt incremented; `available_at` set with backoff |
| `running` | `failed_terminal` | Worker | Classified permanent error; dead-letter record created |
| `running` | `cancelled` | Worker or operator | Cancellation recorded; no further side effects |
| `leased` / `running` | `queued` | Lease reaper or shutdown handler | Only when the lease expired or the worker released it |
| `failed_terminal` | `queued` | Authorized replay | New attempt lineage, same dedupe key, audit record |
| `succeeded` | `queued` | Authorized reconciliation | Rare; must be explicitly idempotent and audited |

Rules:

- One transition has one writer. Two components writing the same state produce races that retries cannot fix.
- Acknowledgement happens after the terminal state is durable. A crash between side effect and acknowledgement is expected; the idempotency key absorbs it.
- `succeeded` records must survive at least as long as the maximum redelivery or replay window. Deleting them early turns dedupe into a coin flip.
- A lease expiry is not proof that work stopped. Treat a reclaimed job as potentially concurrent with the old worker.
- Keep attempt and elapsed-time budgets separate. A job can be under its attempt cap and already past its usefulness.
## Deriving the idempotency key

A useful key identifies the business effect, not the delivery. Ask: "If this exact effect already happened, what identifies it?"

| Job | Weak key | Strong key |
|---|---|---|
| Send invoice receipt | Random message ID | `invoice:{invoice_id}:receipt:v1` |
| Charge a card | Queue delivery ID | `payment:{payment_intent_id}:capture` |
| Send a welcome email | Retry attempt ID | `user:{user_id}:welcome:v1` |
| Sync a CRM contact | Timestamp | `crm:{tenant_id}:contact:{contact_id}:v{n}` |
| Generate a monthly statement | Run ID | `statement:{account_id}:{yyyy-mm}` |

Derivation checklist:

1. Include the tenant or account when the same entity ID can exist twice.
2. Include the operation, not just the entity, so two legitimate effects are not collapsed.
3. Include a payload or policy version only when the effect truly changes; otherwise a retry after a deploy may duplicate.
4. Normalize unstable inputs such as casing, whitespace and time zone before hashing.
5. Store the key under a unique constraint together with the outcome, not only in a cache.
6. Choose a retention period longer than the longest possible redelivery, replay or reconciliation window.

Dedupe is not exactly-once. It is a bounded guarantee that a repeated key produces one recorded effect. State the window and what happens after it.

## Dedupe record shape

| Field | Purpose |
|---|---|
| `dedupe_key` | Unique business identity |
| `job_type` and schema version | Prevent cross-job collisions |
| `status` | `in_progress`, `succeeded`, `failed_terminal` |
| `result_ref` | Pointer to the created receipt, charge or message |
| `first_seen_at`, `expires_at` | Retention and audit |
| `attempt_lineage` | Original job ID for replay tracing |

Concurrent duplicate deliveries must collide on the unique constraint and then read the existing outcome. A check-then-insert without a constraint is a race, not a dedupe.

## Transactional handoff and outbox

Choose one of these patterns and write down which:

1. **Job row in the same transaction.** Insert the job into a database table in the same transaction as the business change. A worker claims it with `FOR UPDATE SKIP LOCKED` or an equivalent compare-and-set. No broker publish step exists to lose.
2. **Transactional outbox.** Insert an outbox row in the business transaction. A relay publishes it and marks it dispatched. Consumers dedupe by event ID. The relay may publish twice; it must not lose.
3. **Broker publish after commit.** Only acceptable when a missed publish is detectable and repairable; never swallow an enqueue failure.
4. **Dual write.** Broker publish plus a separate database update without an outbox or reconciliation; reject for business-critical work.

Outbox checklist:

- [ ] Outbox insert is in the same transaction and rolls back with the business change.
- [ ] Relay claims rows with a lease and records attempts.
- [ ] Publication is at-least-once; the consumer's dedupe key is the event ID or business key.
- [ ] Dispatched rows are retained long enough to diagnose gaps, then pruned.
- [ ] Ordering, if required, is per aggregate key and stated explicitly.
- [ ] A backlog alert exists on undispatched row age, not only on relay process health.

## Payload versioning

- Put a version on the job type, for example `invoice.receipt.v2`.
- During a rolling deploy, old and new workers coexist. New producers must not emit a payload that old consumers cannot parse unless the old consumers are drained first.
- Additive optional fields are usually safe. Renaming, retyping or removing a field is a new version.
- Validate the payload at both ends. Enqueue validation catches producer bugs; consume validation protects against tampering and schema drift.
- Keep a maximum payload size and reject larger input with a permanent failure rather than truncating it.

## Terminal outcomes

Every job needs exactly one of these endings, and a way to observe it:

| Outcome | Meaning | Operator action |
|---|---|---|
| `succeeded` | Effect recorded durably | None; retain dedupe record |
| `failed_terminal` | Permanent failure or budget exhausted | Triage, fix cause, replay deliberately |
| `cancelled` | Deliberately stopped | Verify no partial effect remains, or reconcile |
| `expired` | Past its usefulness before execution | Decide whether to skip or regenerate |

An operator cannot distinguish "still running" from "lost" without a lease and an age metric. Add both.

## Sources

- PostgreSQL documentation, *SELECT — The Locking Clause* (checked 2026-12-07): https://www.postgresql.org/docs/current/sql-select.html
- PostgreSQL documentation, *Explicit Locking* (checked 2026-12-07): https://www.postgresql.org/docs/current/explicit-locking.html
- The Twelve-Factor App, *Backing services* (checked 2026-12-07): https://12factor.net/backing-services
- CloudEvents specification (checked 2026-12-07): https://github.com/cloudevents/spec
- AWS Builders' Library, *Making retries safe with idempotent APIs* (checked 2026-12-07): https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- IETF, *The Idempotency-Key HTTP Header Field* (Internet-Draft, checked 2026-12-07): https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
