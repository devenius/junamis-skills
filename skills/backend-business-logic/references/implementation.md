# Business-logic implementation patterns

## When to load this reference

Load when you are changing a write use case rather than only reviewing it: shaping the service contract, placing the transaction, choosing a concurrency guard, adding an idempotency record, wiring an outbox, or mapping domain errors. Load it before editing the handler so the invariant and failure contract are written first.

## 1. Service contract shape

The use case returns one typed result. Transport code maps it; infrastructure exceptions do not escape.

```ts
type RefundResult =
  | { ok: true; refundId: string; replayed: boolean }
  | { ok: false; error: 'not_found' | 'not_refundable' | 'amount_exceeds_charge' | 'conflict' | 'dependency_unavailable'; retryable?: boolean }
```

| Contract element | Rule |
|---|---|
| Input | Explicit command fields; no raw request, ORM entity or mutable bag |
| Identity | Principal and tenant resolved inside the use case, not trusted from input |
| Success | Typed value with the resource ID and whether it was a replay |
| Expected failure | Enumerated domain error plus safe detail; no stack or SQL |
| Infrastructure failure | One retryable/unavailable result or a thrown typed error; never a driver exception |

## 2. Invariant placement

Enforce the invariant at the narrowest point every caller must pass: entity or aggregate method for local state, domain service for cross-aggregate rules, database constraint as the final guard, and transport validation only as fast feedback.

```ts
// Use case guard, backed by a conditional statement in the repository.
const changed = await stock.reserve(sku, quantity) // UPDATE ... WHERE available >= quantity
if (!changed) return { ok: false, error: 'out_of_stock', sku }
```

A controller check such as `if (stock < qty) return 400` is not sufficient: two requests can pass it. The database-enforced update or constraint decides.

## 3. Transaction boundary decision table

| Operation | Transaction | Commit owner | Notes |
|---|---|---|---|
| Insert parent and children | Yes | Use case | Partial graph is invalid |
| Read-modify-write on one row | Yes, with a guard | Use case | Use conditional update or version check |
| Multi-row invariant (ledger, inventory) | Yes | Use case | Keep short; expect serialization conflicts |
| Local write plus event publish | Yes, plus outbox | Use case | The outbox row is part of the transaction |
| Local write plus provider call | Local transaction only | Use case | Provider call after commit, with intent record |
| Bulk import | Batched transactions | Batch runner | Checkpoint per batch; idempotent on retry |

Rules:

- The transaction opens at the use-case boundary, not in the HTTP handler and not deep inside an unrelated repository helper.
- Pass the transaction handle explicitly to every participating repository call. Do not hide it in module state or a request-global singleton.
- Never nest a second independent transaction inside the first. If an ORM joins nested callbacks, verify whether it uses a savepoint and whether rollback semantics match the invariant.
- No remote I/O, file write, email, queue publish (outside an outbox insert) or long computation inside the transaction.

## 4. Concurrency guards

### Conditional update

```sql
UPDATE inventory
SET available = available - $1,
    version = version + 1
WHERE sku = $2 AND available >= $1;
-- zero rows affected means out of stock or version conflict
```

Best for counters and status transitions; handle zero rows, never as silent success.

### Optimistic version check

Use `UPDATE ... WHERE id = $1 AND version = $2` when a read happened earlier (form, API `If-Match`, background review). On zero rows, reload and return a conflict; do not retry with the stale version.

### Pessimistic row lock

`SELECT ... FOR UPDATE` suits a short read-modify-write with bounded contention. The lock is held until commit; a provider call or human step inside that window blocks other writers and can exhaust the pool.

### Unique constraint and idempotency record

```sql
INSERT INTO idempotency_record (scope, key, fingerprint, state)
VALUES ($1, $2, $3, 'in_progress')
ON CONFLICT (scope, key) DO NOTHING
RETURNING id;
```

Zero rows means a record already exists: load it, compare the fingerprint, and replay or conflict. The database, not a pre-check, decides the winner.

### Isolation and retries

PostgreSQL documents serialization failures under Repeatable Read and Serializable (`SQLSTATE 40001`); MySQL/InnoDB reports deadlocks (`1213`) and lock wait timeouts (`1205`). Verify the code your driver exposes. Retry the whole transaction, not a statement, with a small bounded count and jitter. Isolation and lock modes belong to `database-transactions` (planned).

## 5. Idempotency record design

```sql
CREATE TABLE idempotency_record (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scope text NOT NULL, key text NOT NULL, fingerprint bytea NOT NULL,
  state text NOT NULL, response_status integer, response_body jsonb,
  resource_id text, created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  CONSTRAINT idempotency_scope_key UNIQUE (scope, key)
);
```

| Step | Behavior |
|---|---|
| First request | Insert `in_progress`, run the use case, store the result, set `succeeded` or `failed` in the same transaction as the business write where possible |
| Same key and fingerprint after success | Return the stored status and body; mark `replayed` |
| Same key and fingerprint while in progress | Return `409` or wait with a bounded timeout; do not run the effect twice |
| Same key, different fingerprint | Return `409` or `422` (per your contract); never return the first result |
| Key expired | Treat as a new request; document the retention window |
| Failed outcome | Decide whether failures are replayable; validation failures usually are not stored |

Scope must include the principal or tenant unless keys are globally unguessable and the resource is not user-specific. Validate key length and character set before lookup. Clean up by `expires_at` in bounded batches.

Never use an in-memory `Map`, an evicting cache or a "check then insert" without a unique constraint; each loses under concurrency or restart.

## 6. Outbox and post-commit effects

```sql
BEGIN;
UPDATE orders SET status = 'placed' WHERE id = $1;
INSERT INTO outbox (id, aggregate_id, type, payload, created_at)
VALUES ($2, $1, 'order.placed', $3, now());
COMMIT;
```

A relay reads unpublished rows in order, publishes, then marks them published. It can crash between publish and mark, so delivery is at least once; consumers deduplicate by event ID. The outbox row and the state change must share a transaction.

Place domain events as an outbox row in the same transaction; send email post-commit keyed by a notification ID; for payments, record local intent with a provider idempotency key and reconcile after.

Compensation is not rollback: after a commit, append a corrective transaction or reconcile with the provider, and make the compensation idempotent.

## 7. Error mapping

| Domain result | Typical transport | Retryable by caller | Notes |
|---|---|---|---|
| `forbidden` | `403` | No | Do not reveal resource existence when policy requires hiding it |
| `not_found` | `404` | No | Also used to hide another tenant's resource |
| `conflict` / stale version | `409` or `412` | Sometimes | Include a safe current-state hint only if policy allows |
| `out_of_stock` / business rule | `409` or `422` | No | Follow the API contract, not a generic mapping |
| `dependency_unavailable` | `503` | Yes | Include `Retry-After` only when known |
| Unexpected exception | `500` | Maybe | Log with correlation ID; return no internals |

Map once, at the use-case or transport adapter boundary. Do not let repository code decide HTTP status. Keep a correlation ID in logs and, if the contract allows, in the response.

## Sources

- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- PostgreSQL 19, *Explicit Locking*, accessed 2026-12-07: https://www.postgresql.org/docs/current/explicit-locking.html
- MySQL 8.4 Reference Manual, *Transaction Isolation Levels* and *Deadlocks in InnoDB*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
- RFC 9110, *HTTP Semantics*, June 2022, sections 9.2.2 (idempotent methods) and 15.5 (client errors), accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- IETF HTTPAPI Working Group, *The Idempotency-Key HTTP Header Field*, draft-09, 2026-11-21 (active Internet-Draft), accessed 2026-12-07: https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
- Chris Richardson, *Pattern: Transactional outbox*, accessed 2026-12-07: https://microservices.io/patterns/data/transactional-outbox.html
- Stripe, *Idempotent requests*, accessed 2026-12-07: https://docs.stripe.com/api/idempotent_requests
