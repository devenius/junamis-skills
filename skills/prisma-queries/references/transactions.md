# Prisma transactions and concurrency

## When to load this reference

Load when a Prisma write spans more than one row or model, when choosing between nested writes, array transactions and interactive transactions, or when isolation, timeouts, retries and optimistic concurrency must be specified.

## 1. Choose the form by dependency

| Situation | Form | Why |
|---|---|---|
| Parent and children created together | Nested write | One API call, one transaction, generated parent ID available |
| Independent writes of different models | `$transaction([...])` | Atomic batch; results are returned in order |
| Read, decide, write | Interactive `$transaction(async (tx) => ...)` | Application logic between statements |
| Same-model bulk update/delete | `updateMany`/`deleteMany` | One statement; already atomic |
| Large import or backfill | Batched transactions | Bounded lock time and memory |
| Report needing one snapshot | Interactive transaction with an isolation level | Consistent reads across statements |

Do not wrap unrelated writes in a transaction "for safety". It increases lock time and connection hold time without adding an invariant.

## 2. Nested writes

```ts
const user = await prisma.user.create({
  data: {
    email,
    memberships: {
      create: { organizationId, role: "MEMBER" },
    },
    posts: {
      create: [{ title: "First" }, { title: "Second" }],
    },
  },
  select: { id: true, email: true },
});
```

- Nested writes are transactional for the related graph.
- You can reference the generated parent ID inside the same nested write.
- `createMany` cannot nest further relations; use `create` when the graph must go deeper.
- Nested writes do not make an invariant atomic across unrelated aggregates. Use an interactive transaction and a single handle for that.

## 3. Array transactions

```ts
const [deletedPosts, deletedUser] = await prisma.$transaction([
  prisma.post.deleteMany({ where: { authorId: id } }),
  prisma.user.delete({ where: { id } }),
]);
```

- Operations run sequentially, in array order.
- The API cannot pass a generated ID from one operation to the next. Use nested writes or pre-generated IDs.
- Each operation uses the same transaction, so a failure rolls back all of them.
- Options such as `isolationLevel` can be passed as the second argument.

## 4. Interactive transactions

```ts
const transfer = await prisma.$transaction(
  async (tx) => {
    const sender = await tx.account.update({
      where: { id: fromId },
      data: { balance: { decrement: amount } },
      select: { balance: true },
    });
    if (sender.balance < 0) throw new InsufficientFunds();

    return tx.account.update({
      where: { id: toId },
      data: { balance: { increment: amount } },
      select: { id: true, balance: true },
    });
  },
  { maxWait: 2_000, timeout: 5_000, isolationLevel: "Serializable" },
);
```

- Use `tx`, not the global client, for every statement in the callback. A global call runs outside the transaction and can commit independently.
- `maxWait` bounds acquisition (default 2000 ms); `timeout` bounds the callback (default 5000 ms). Set both relative to the request deadline.
- Keeping the callback short is a correctness and capacity rule: it holds one connection and any locks for its duration.
- Do not perform HTTP calls, email, file uploads or user think-time inside. Write an outbox row and dispatch after commit instead.
- An unhandled throw rolls back. A caught error that is swallowed commits whatever happened before it.

## 5. Isolation

Prisma exposes the provider's levels; the default is the database default (PostgreSQL `ReadCommitted`, MySQL `RepeatableRead`, SQL Server `ReadCommitted`, SQLite/CockroachDB `Serializable`).

| Level | Prevents | Still possible |
|---|---|---|
| `ReadCommitted` | Dirty reads | Non-repeatable reads, phantoms, write skew |
| `RepeatableRead` | Non-repeatable reads, many phantoms | Write skew (provider-dependent) |
| `Serializable` | Serializable anomalies | Serialization failures that must be retried |

Raise isolation only for a named anomaly. `Serializable` increases conflict/retry cost and is not a default. MongoDB does not support isolation levels.

## 6. Retry policy

```ts
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function withRetry<T>(fn: () => Promise<T>, max = 3): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= max || !isRetryable(error)) throw error;
      await sleep(2 ** attempt * 50 + Math.random() * 50);
    }
  }
}

function isRetryable(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: string }).code === "P2034";
}
```

- Retry the whole transaction, not a single statement inside it.
- Retry only `P2034` (write conflict/deadlock) and provider-documented transient connectivity errors.
- Never retry validation errors, unique-constraint violations or business-rule failures without an explicit reconciliation.
- Put a bound and a budget on retries; a retry storm amplifies load during an incident.
- Make the operation idempotent where possible, so a retry cannot duplicate an effect.

## 7. Optimistic concurrency

```ts
const updated = await prisma.seat.updateMany({
  where: { id: seatId, version: expectedVersion },
  data: { claimedBy: userId, version: { increment: 1 } },
});

if (updated.count === 0) throw new Conflict("Seat changed; reload");
```

A version column plus a guarded `updateMany` avoids lost updates without holding a lock between the read and the write. Treat `count === 0` as a conflict, not as success.

## 8. Upserts and unique constraints

`upsert` is convenient but not a guarantee against races. Under concurrency, two callers can both decide to insert and one receives `P2002`.

```ts
try {
  return await prisma.user.upsert({
    where: { email },
    create: { email, name },
    update: { name },
  });
} catch (error) {
  if ((error as { code?: string }).code === "P2002") {
    return prisma.user.findUniqueOrThrow({ where: { email } });
  }
  throw error;
}
```

The reconciliation read is only correct if the unique key identifies the intended row. A tenant-scoped uniqueness rule needs the tenant in the `where`.

## 9. Anti-patterns

| Anti-pattern | Consequence | Better |
|---|---|---|
| Transaction opened in a controller and another in a repository | Two connections, split commit | One owner and one handle |
| Global client used inside `$transaction` | Statement commits outside | Pass `tx` everywhere |
| HTTP/provider call inside the callback | Locks and connection held for seconds | Outbox or post-commit job |
| Catching and ignoring an error inside the callback | Partial work commits | Rethrow or explicitly roll back |
| Retrying every error | Amplified load, duplicate effects | Retry only `P2034`/transient |
| `Promise.all` inside an interactive transaction | No parallelism, possible misuse | Sequential or move reads out |
| Long export inside one transaction | Lock and pool exhaustion | Batched reads or a read-only snapshot |

## 10. Verification

- Force a failure between two writes; assert neither is visible and the connection returns to the pool.
- Run two concurrent guarded updates; assert exactly one wins and the other reports a conflict.
- Run a serialization-conflict scenario at `Serializable`; assert retry succeeds within budget and non-retryable errors do not retry.
- Check that every write in the callback uses `tx`; a log of the statements should show one connection.
- Verify timeout behavior produces a defined error, not a hung request.

## Sources

- Prisma, *Transactions and batch queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions
- Prisma, *Relation queries* — nested writes (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries
- Prisma, *Error reference* — P2028, P2034 (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- PostgreSQL 19, *Transaction Isolation* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/transaction-iso.html
- MySQL 8.4 Reference Manual, *Transaction Isolation Levels* (accessed 2026-12-07): https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
