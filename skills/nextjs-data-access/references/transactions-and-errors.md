# Transactions and error translation

## When to load this reference

Load when a mutation writes more than one row, when a transaction handle must cross a service boundary, when retries or duplicate writes are possible, or when driver errors are leaking into actions, handlers or the browser. Load it before adding `try/catch` in an endpoint: the mapping belongs in the data layer, once.

## 1. Decide whether a transaction is required

A transaction protects an invariant across statements. Use one when two or more writes must commit or roll back together, or when a read must see a consistent snapshot before a write.

| Operation | Transaction? | Reason |
|---|---|---|
| Insert one independent row | Usually no | A single statement is atomic |
| Insert an invoice and its line items | Yes | Partial invoices are invalid |
| Decrement stock then create an order | Yes, with the right isolation/locking | Concurrent reads can oversell |
| Update a row and append an audit event | Yes | The audit trail must match the change |
| Write locally then call a payment provider | No single database transaction can span both | Use an outbox or a compensating flow |
| Send an email after commit | Not inside the transaction | External I/O holds locks and can time out |

Isolation level, locking and deadlock policy belong to `database-transactions` (planned). This reference decides **where** the boundary sits and how it is passed.

## 2. Open the unit of work in the data layer

The endpoint should call one intention-revealing function. It should not compose repository calls inside its own transaction, because that leaks persistence mechanics into the handler and makes the invariant depend on caller discipline.

```ts
// src/server/orders/place-order.ts
import 'server-only'
import { db } from '@/server/db'
import { requireMembership } from '@/server/auth'
import { mapDataError } from '@/server/errors'

export async function placeOrder(input: {
  orgId: string
  items: Array<{ sku: string; quantity: number }>
}) {
  const principal = await requireMembership(input.orgId)

  try {
    return await db.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: { orgId: principal.orgId, createdById: principal.userId },
      })

      await tx.orderItem.createMany({
        data: input.items.map((item) => ({ orderId: order.id, ...item })),
      })

      await tx.auditEvent.create({
        data: { orgId: principal.orgId, type: 'order.created', subjectId: order.id },
      })

      return { orderId: order.id }
    })
  } catch (error) {
    throw mapDataError(error)
  }
}
```

Rules:

- The transaction handle is explicit (`tx`) and passed only to functions that accept it.
- Every write that participates in the invariant uses the same handle.
- The callback returns a DTO or an ID, not an ORM entity.
- The transaction is as short as possible. Do no network calls, file writes, email sends or LLM calls inside it.
- The endpoint receives one result or one domain error; it does not see `tx`.

If a repository function is reused outside a transaction, give it an optional handle parameter with a clear default, or provide two functions (`createOrder(tx, ...)` and a unit-of-work wrapper). Do not hide a global mutable transaction in module state; concurrent requests will share it.

## 3. Do not use React `cache` as a transaction or request store

`React.cache` deduplicates a function result within a render pass. It is not a transaction, not a unit of work and not shared across Server Actions or Route Handlers. Using it to pass a transaction handle between functions is unsafe: the scope is wrong, and the handle may be reused after commit or across concurrent work.

Pass the handle as an argument. If a framework abstraction makes that impossible, wrap the whole operation in one function rather than smuggling state through a cache.

## 4. Retries and idempotency

Retry only failures that are safe to repeat:

| Failure class | Retry? | Guard |
|---|---|---|
| Connection reset before commit | Sometimes | The operation must be idempotent or the transaction must be safely retryable |
| Deadlock or serialization failure | Yes, bounded | Retry the whole transaction with jitter; do not retry a partial callback |
| Unique constraint violation | No | Translate to conflict; the caller decides |
| Validation or authorization failure | No | Terminal |
| Timeout after commit is unknown | Careful | Use an idempotency key or a status-check read; blind retry can duplicate |
| External provider 5xx | Only with a provider idempotency key | Otherwise reconcile by status |

A retry loop belongs around the unit of work, not around each statement. Bound attempts (for example three), add jitter, and stop on a terminal error. Do not retry inside an open transaction after an error; the transaction is usually aborted.

Use a unique constraint or an idempotency record as the final guard against duplicates. Application-level "check then insert" races under concurrency; the database constraint does not.

## 5. Translate errors once

Define a small domain error set. Repositories throw these; actions and handlers map them to a response. They must not parse driver codes.

```ts
// src/server/errors.ts
export type DataErrorCode =
  | 'not_found'
  | 'conflict'
  | 'invalid_reference'
  | 'rate_limited'
  | 'dependency_unavailable'
  | 'unexpected'

export class DataError extends Error {
  constructor(
    readonly code: DataErrorCode,
    message: string,
    readonly cause?: unknown,
  ) {
    super(message)
    this.name = 'DataError'
  }
}
```

| Domain error | Typical trigger | Safe caller message | Retryable? |
|---|---|---|---|
| `not_found` | No row, or a row the caller may not see | "Not found" | No |
| `conflict` | Unique or version constraint | "Already exists" or "Changed since you loaded it" | No, unless the caller refetches |
| `invalid_reference` | Foreign key to a missing or forbidden parent | "Invalid reference" | No |
| `rate_limited` | Quota or provider limit | "Try again later" with `Retry-After` | Yes, after the delay |
| `dependency_unavailable` | Connection, timeout, upstream failure | "Temporarily unavailable" | Sometimes, bounded |
| `unexpected` | Unclassified bug | "Something went wrong" plus a correlation ID | No automatic retry |

Map driver-specific conditions behind small predicates (`isUniqueViolation`, `isForeignKeyViolation`, `isSerializationFailure`) so the rest of the code is engine-agnostic. Consult the ORM or driver documentation for the exact error shape and code for the installed version.

## 6. Logging and leakage

- Log the operation, domain code, correlation ID, duration and a safe identifier. Do not log the full row, SQL parameters containing personal data, or the connection string.
- Keep the raw driver error as `cause` for server logs; do not serialize `cause` into a response.
- Return a stable code and a human-readable message. Stack traces, table names, SQL fragments and constraint names are internal.
- A `not_found` for an unauthorized resource is often safer than `forbidden`, because it does not reveal existence. Follow the product's policy and be consistent.
- Distinguish client errors from server errors at the endpoint. A validation failure is not a `500`, and an unexpected exception is not a `400`.

## 7. Verification checklist

- Every multi-write operation has one named unit of work.
- A forced failure between writes leaves no partial state.
- The transaction handle is passed explicitly and never stored globally.
- No external call runs inside a transaction.
- Retries are bounded, jittered and limited to retryable classes.
- Duplicate submission is prevented by a unique constraint or idempotency record.
- Driver error codes are translated in one place, with tests for each domain code.
- Responses contain no raw driver message, SQL or stack trace.
- Logs contain a correlation ID and no secrets or full personal records.

## Sources

- PostgreSQL, *Transaction Isolation* (current documentation), accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- PostgreSQL, *Transactions* tutorial, accessed 2026-12-07: https://www.postgresql.org/docs/current/tutorial-transactions.html
- Prisma, *Transactions*, accessed 2026-12-07: https://www.prisma.io/docs/orm/prisma-client/queries/transactions
- node-postgres, *Transactions*, accessed 2026-12-07: https://node-postgres.com/features/transactions
- Next.js, *Data Security* (last updated 2026-11-11), accessed 2026-12-07: https://nextjs.org/docs/app/guides/data-security
- React, *cache* — scope caveat, accessed 2026-12-07: https://react.dev/reference/react/cache
