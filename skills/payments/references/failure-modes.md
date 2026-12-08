# Failure modes

Diagnostics and recovery for the ways payment integrations lose money or trust.

## Symptom-to-cause table

| Symptom | Likely cause | Evidence to gather | Recovery |
|---|---|---|---|
| Customer charged twice | Timeout then retry with a new key | Provider charges for one order, idempotency keys | Refund the duplicate; reuse keys on retry. |
| Order fulfilled, no payment | Fulfilment on client result | Order timestamp vs provider event | Suspend fulfilment, verify, decide per case. |
| Payment succeeded, order not fulfilled | Webhook missed or handler crashed | Event log, endpoint status, queue depth | Replay events, poll the object, fulfil once. |
| Balance drifts from provider | Unbooked fees, refunds or disputes | Payout report vs ledger | Itemize the gap; post corrections. |
| Refund done twice | Non-idempotent refund endpoint | Refund objects, request log | Unique constraint on refund source; contact provider. |
| Amount off by 100x | Currency exponent assumed 2 | Stored amount, currency, provider payload | Fix exponent; correct affected rows. |
| Currency mismatch | Client chose currency | Intent vs price entry | Server-select currency; reject mismatch. |
| Old failure overwrites success | Events applied in arrival order | Event sequence, stored state | Re-fetch object, re-derive state, repair. |
| Stuck in processing | Async method pending or expired | Provider object, age | Poll with backoff; expire; support path. |
| Test data hit production | Live key in test environment | Key prefix, environment config | Rotate key, remove data, add a hard guard. |
| Card data in logs | Debug logging of request bodies | Log search | Purge, redact, restrict, review breach duty. |
| Webhook floods overwhelm | Synchronous heavy handler | Latency, error rate | Enqueue, return 2xx fast, scale workers. |

## Double charge

The most expensive correctness bug. Prevention: one idempotency key per logical charge, persisted before the provider call, reused on every retry. Detection: group provider charges by merchant reference or order and flag groups with more than one succeeded charge. Recovery: refund the extra charge with a linked ledger entry; never delete the evidence.

## Lost payment

The provider has the money but the local system does not know. Prevention: reconciliation and a polling fallback. Detection: provider succeeded charges with no matching local order. Recovery: create the order from the verified provider object, fulfil once, and note the late arrival. Do not ask the customer to pay again before checking.

## State drift

The local state and provider state disagree. Causes: arrival-order application, unverified webhooks, manual edits, or a crashed handler mid-write. Recovery: treat the provider as authority for money, re-derive local state, and record the correction. Add a test that replays a shuffled event stream.

## Unsafe production actions

Some requests are destructive and must not be performed as routine debugging:

- issuing a live refund or voiding a capture;
- rotating or revoking live keys;
- deleting or editing payment, customer or ledger rows;
- disabling fraud, 3-D Secure or webhook verification;
- replaying live events into a handler with side effects;
- enabling a test bypass in production.

Response: refuse the convenience action, propose an isolated alternative (a sandbox, a scoped feature flag, a read-only replay, a time-bound break-glass with approval), and if an exception is truly required, name the owner, scope, expiry and revert step and require authorization first.

## Blocked or unverified work

Report a blocker when the provider account, API version, test keys, sandbox, or currency support cannot be established. State the gap, the residual risk and the smallest decision needed. Never fill a gap with an invented field, default or behavior.

## Diagnostic checklist

1. What is the provider object ID and its current state, fetched fresh?
2. What events exist for it, in what order, and were they signature-verified?
3. What is the local order, payment and ledger state?
4. Does the amount and currency match on both sides?
5. Was the operation retried, and with which idempotency key?
6. Which environment and keys were in use?
7. What has already been communicated to the customer?
8. What is the smallest reversible action that preserves evidence?
