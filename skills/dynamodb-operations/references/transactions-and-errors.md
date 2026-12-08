# Transactions and errors

## Conditional writes

```text
UpdateItem
  Key: { PK: "ORDER#1", SK: "ORDER" }
  UpdateExpression: "SET #v = #v + :one, updatedAt = :now"
  ConditionExpression: "#v = :expected AND attribute_not_exists(deletedAt)"
  ExpressionAttributeValues: { ":one": 1, ":now": "...", ":expected": 4 }
  ReturnValuesOnConditionCheckFailure: ALL_OLD
```

- The condition is evaluated against the latest committed item.
- A failed condition raises `ConditionalCheckFailedException` and still consumes write capacity (based on the existing item size, minimum 1).
- A condition on the attribute being updated is idempotent; an unconditional counter increment is not.
- `ALL_OLD` returns the current item so the caller can resolve the conflict without a second read.

## Idempotency

- For single-item writes, use a condition (for example, idempotency key attribute must not exist) or read-before-retry after an ambiguous 500/timeout.
- For transactions, supply `ClientRequestToken`. It is valid for 10 minutes; reusing it with different parameters raises `IdempotentParameterMismatch`.
- Keep the idempotency key with the result so a retry can return the stored outcome.

## Transactions

- `TransactWriteItems`: up to 100 actions, 4 MB aggregate, one or more tables in the same account and Region.
- `TransactGetItems`: up to 100 gets, 4 MB.
- Actions: `Put`, `Update`, `Delete`, `ConditionCheck`.
- Cannot target indexes, and cannot operate on the same item twice in one transaction.
- Each item costs twice the underlying capacity, even if the transaction is cancelled.
- `TransactionCanceledException` carries `CancellationReasons` per item. The SDK does not retry it.
- `TransactionConflictException` means a concurrent operation touched an item; retry the whole transaction with backoff.
- No cross-Region transactions in global tables.
- Stream records from one transaction may arrive at different times and interleaved with others; do not assume atomicity in the consumer.

## Error classes

| Error | Retry? | Handling |
|---|---|---|
| `ProvisionedThroughputExceededException` | Yes | Backoff with jitter; then capacity or key fix. |
| `ThrottlingException` | Yes | Same; inspect reason. |
| `RequestLimitExceeded` | Yes | Account quota; backoff then increase or reduce. |
| `ReplicatedWriteConflictException` | Yes | MRSC global table conflict; retry. |
| `ConditionalCheckFailedException` | No | Resolve conflict; do not blind-retry. |
| `TransactionConflictException` | Yes | Retry transaction with backoff. |
| `TransactionCanceledException` | Depends | Inspect cancellation reasons. |
| `InternalServerError` (500) | Yes, carefully | Write outcome unknown: re-read or use idempotent write. |
| `ServiceUnavailable` (503) | Yes | Backoff. |
| `ValidationException` | No | Fix request or size. |
| `ResourceNotFoundException` | No | Fix table/endpoint/Region. |
| `AccessDeniedException` | No | Fix IAM. |

## Retry policy

- SDKs retry retryable errors automatically with exponential backoff.
- Add jitter when many clients retry together.
- Cap attempts and total elapsed time (the guidance suggests investigating after about a minute).
- Distinguish throttle retries from ambiguous-write retries; only the latter need idempotency.
- `BatchWriteItem`/`BatchGetItem` return unprocessed items/keys; retry them with backoff.

## Testing

Inject a throttle, a timeout after a successful write, and a condition conflict. Assert that the client ends in one correct state and does not double-apply. Record what was simulated and what was not.
