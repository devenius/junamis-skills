# Retries and idempotency

Retries turn a flaky provider into a reliable system only if they are classified and deduplicated. Unclassified retries turn one failure into two notifications.

## Error classification

| Class | Examples | Action |
|---|---|---|
| Transient | Provider 5xx, timeout before response, connection reset, `429` with retry-after | Retry with exponential backoff and jitter |
| Permanent | Invalid/expired token, payload too large, malformed request, bad credentials, wrong topic | Do not retry; fix or prune |
| Ambiguous | Timeout after the request may have been accepted | Retry with the same idempotency key, if the provider supports it; otherwise verify before resending |
| Quota | Rate limit or daily quota | Back off, queue, and surface to operators |

Read the provider's documented error codes; do not guess from the HTTP status alone.

## Backoff

- Exponential with a cap and full jitter.
- Respect `Retry-After` when provided.
- Bound the total attempts and age; move exhausted messages to a dead-letter store with the reason.
- Separate retry budgets per provider so one failing provider does not starve the others.

## Idempotency

1. The producer creates an event key, e.g. `notif:{event_id}:{recipient_id}:{channel}`.
2. The send worker records the key and its state (`pending`, `sent`, `failed`) in a durable store before calling the provider.
3. A retry reuses the key; if a send already succeeded, it is skipped.
4. The provider response (message ID) is stored with the key for reconciliation.
5. The key has a retention window longer than the maximum retry age.

Provider-side collapse IDs (`apns-collapse-id`, web push `Topic`, FCM collapse keys) reduce visible duplicates but are not a correctness guarantee: they depend on the provider and the user-visible replacement rules. Keep your own idempotency.

## Exactly-once is not on offer

Push is at-least-once at best, and often at-most-once. Design for "no duplicate user-visible notification" with a dedupe key, not for exactly-once delivery. Accept that a lost notification must have a durable in-app or email record if it matters.

## Fallback interaction

- Fall back only on a classified, observable failure or on missing acknowledgement within a window.
- Use the same event key across channels so the fallback can replace rather than duplicate.
- Do not fall back on ambiguous errors; you may send twice.

## Testing

- Force a timeout and confirm no duplicate.
- Force a 5xx and confirm backoff and eventual dead-letter.
- Force an invalid token and confirm no retry loop.
- Replay the same event twice and confirm one user-visible result.
