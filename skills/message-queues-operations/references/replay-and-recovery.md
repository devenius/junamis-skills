# Replay and recovery

Version anchor: replay mechanics differ by broker. Confirm the tool and its behavior against the installed Kafka 4.4.0, RabbitMQ 4.4.1 or SQS tooling (2026-12-08). Broker-specific commands belong to `kafka-operations` and `rabbitmq-operations`.

## Replay is a production change

A replay re-runs history against code and data that have moved on. It can repeat charges, emails, inventory changes and audit entries, and it can flood a consumer or a downstream dependency. Treat it like a deployment: scope, approval, staged rollout, observation, rollback.

## Decide whether to replay

| Situation | Replay? | Alternative |
|---|---|---|
| Consumer bug dropped events, source is intact | Yes, after the fix and with idempotency | Reconcile from the source |
| DLQ of permanent validation errors | Only after transforming or fixing the cause | Discard with a recorded reason |
| DLQ of transient downstream failures | Yes, scoped and rate-limited | Let the retry queue handle it |
| Duplicate effects already applied | No, until idempotency is proven | Repair the effects, then reconcile |
| Retention expired the messages | No, the broker no longer has them | Rebuild from the outbox or source database |
| Offset was reset wrongly | Replay forward from the correct position | Restore from a replica if available |

## The replay procedure

1. **Inventory** the messages: count, age, type, schema version, error class, and whether any are sensitive.
2. **Find the cause** and fix it. Replaying into an unfixed consumer just refills the DLQ.
3. **Prove idempotency**: a duplicate of an already-processed message must produce one effect. If not, fix that first.
4. **Choose the destination**: the original queue (risks order and load), a dedicated replay queue with the same consumer, or a shadow consumer for a dry run.
5. **Dry run**: log or shadow-process without side effects, and compare the expected effects.
6. **Rate limit**: small batches, a delay, and a cap on in-flight work. Watch lag, downstream latency and error rate.
7. **Stop conditions**: error rate above X, latency above Y, duplicate effects observed, downstream saturated. Write them before starting.
8. **Observe**: the replay queue drains, the DLQ does not refill with the same class, the effect counts match the expected.
9. **Rollback**: pause the replay, delete the replay queue if needed, and repair effects if something went wrong.
10. **Record**: how many replayed, how many discarded, the outcome, and who approved it.

## Backlog recovery

A backlog is different from a replay: the messages are unprocessed, not already handled.

- Confirm the cause: traffic, slow dependency, stuck consumer, poison message, broker throttling.
- If the dependency is slow, scaling consumers may make it worse. Fix or shed first.
- If one partition is stuck, inspect the head message; park a poison message deliberately.
- If retention is at risk, decide between extending retention (disk), shedding low-priority work, and accepting loss (with a record).
- After draining, verify that no message expired during the window and reconcile the effects.
- Do not "clear" the queue by purging unless a written decision says those messages are expendable.

## Disk-full recovery

1. Stop non-critical producers if the broker can still accept control operations.
2. Identify what is consuming space: retention, a burst, large messages, DLQ, replicas, orphaned segments.
3. Reduce non-critical retention or move large payloads only with a documented decision.
4. Expand the volume if possible.
5. Never delete a topic or a queue segment to free space without knowing what is in it.
6. Verify broker health, under-replicated resources and that no message was lost.

## Lost messages

If messages are gone (retention, purge, offset reset, broker data loss):

- stop pretending they will come back;
- find the source of truth: the outbox table, the application database, an audit log, the provider;
- reconstruct the events and publish them with their original ids so consumers dedupe;
- reconcile the effects for the gap window;
- record the gap and the affected business entities.

## Verification

- The replay drained and the DLQ error class disappeared.
- Effect counts equal the unique message count, not the delivery count.
- Age and lag returned under the SLO.
- No message expired during the incident.
- A postmortem records the timeline, the cause, the duplicate/loss count and the follow-up.
