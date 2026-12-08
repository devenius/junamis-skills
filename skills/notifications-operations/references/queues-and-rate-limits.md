# Queues and rate limits

The queue is where priority, durability and cost meet. Design it around classes of traffic, not around one generic worker.

## Queue separation

| Class | Example | Priority | Isolation |
|---|---|---|---|
| Security | Password reset, MFA, fraud | Highest | Own queue and workers |
| Transactional | Receipt, order, delivery | High | Own queue or pool |
| Conversational | Message, mention | Medium | Shared |
| Informational | Summary, status | Low | Shared, delayable |
| Marketing | Campaign, newsletter | Lowest | Separate, pausable |

Prove isolation under load: saturate marketing and confirm security latency stays within target.

## Delivery semantics

- At-least-once is the realistic model. Make the consumer idempotent with an event key.
- Visibility timeout must exceed the worst-case provider call plus processing, or messages redeliver while still in flight.
- Dead-letter after a bounded number of attempts, with the error class and payload reference preserved.
- Ordering is per key (user or event), not global. Do not assume FIFO across a partitioned queue.

## Rate limits

| Limit | Key | Typical purpose |
|---|---|---|
| Per user | user_id | Fatigue, abuse |
| Per device | token | Duplicates |
| Per class | event_class | Fairness |
| Per provider | provider/region | Quota and error control |
| Per tenant | tenant_id | Noisy neighbor |
| Global | system | Cost ceiling |

Use a shared store (for example a token bucket in Redis) so limits hold across workers. Define what happens on limit: drop, delay, or downgrade to a lower channel. Say which, and make it observable.

## Backpressure

When the queue is saturated:

1. Shed marketing and informational first.
2. Delay non-urgent classes with a visible reason.
3. Keep security and transactional flowing.
4. Alert the owner before users notice.

Do not add unlimited workers; that shifts the failure to the provider and the bill.

## Fan-out

A campaign to a million users is not a million synchronous provider calls. Use a fan-out stage that materializes per-recipient work in batches, with its own rate limit and a pause switch. Track progress and allow cancel.

## Testing

- Saturate a low-priority queue; measure high-priority latency.
- Kill a worker mid-send; confirm redelivery without duplicate.
- Exceed a provider limit; confirm backoff and no error storm.
- Pause and resume a campaign.
