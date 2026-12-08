# Upgrades, runbooks and incidents

Version anchor: always read the upgrade notes for the versions you actually run. Current release lines on 2026-12-08 are Kafka 4.4.0 and RabbitMQ 4.4.1; broker-specific procedures belong to `kafka-operations` and `rabbitmq-operations`.

## Upgrade planning

1. **Inventory**: broker version, client libraries per service, operating system, disk, replication, plugins, and any managed-service constraint.
2. **Read the notes** for every version between current and target. Look for removed features, changed defaults, protocol changes, and required intermediate versions.
3. **Check compatibility**: client-to-broker and broker-to-client. Some clients must upgrade first, some after; the documentation states the supported order for that release.
4. **Assess behavior changes** that touch your code: ack/commit APIs, rebalance protocol, queue types, default retention, timeouts, authentication.
5. **Test in staging** with the real client and a representative load, including a consumer crash and a rebalance.
6. **Rollback**: keep the previous packages, a broker snapshot if the product supports it, and a tested downgrade or failover. Some upgrades are not reversible; know that before starting.
7. **Window and owner**: schedule, communicate, and watch lag, errors and rebalances during and after.
8. **One change at a time**: do not combine an upgrade with a topology change or a handler rewrite.

Version-dependent examples: Kafka 4.x is KRaft-only (ZooKeeper-era procedures do not apply); RabbitMQ 3.x to 4.x can change queue behavior and defaults. Do not carry a procedure from one major to another without reading the target's notes.

## Rollout patterns

- **Rolling broker upgrade**: one broker at a time, waiting for health and under-replicated resources to recover between steps.
- **Client upgrade**: deploy consumers before producers when the new consumer is backward compatible; otherwise follow the documented compatibility order. Watch commit/ack behavior.
- **Canary consumer**: a small deployment with the new client before the whole fleet.
- **Feature flags** around changed ack/retry behavior so a rollback is a config change, not a redeploy.

## Runbook template

```
# <pipeline name> runbook

## Owned by
team, escalation, dashboard link, alert links

## Symptoms
what the user sees (delay, missing payments, duplicate emails)

## First 5 minutes
1. read age of oldest message and per-partition lag
2. check consumer restarts, rebalances, error rate
3. check downstream dependency health
4. check broker disk and under-replicated resources
5. declare an incident and assign a commander if user impact is confirmed

## Diagnosis
traffic spike | slow dependency | stuck consumer | poison message | broker | disk | upgrade regression

## Safe actions
scale within capacity, pause low-priority producers, park a poison message,
restart a stuck consumer, extend retention with disk headroom

## Destructive actions (require approval)
purge queue, reset offset, delete topic, replay DLQ, shrink retention

## Verification of recovery
age below SLO, no expiry during incident, effects reconciled, duplicate count known

## Rollback
previous version, config flag, failover, restore

## Post-incident
timeline, cause, counts, follow-ups
```

Write the runbook before the incident and rehearse it. A runbook nobody has tried is a hypothesis.

## Incident roles

- **Commander**: decides, coordinates, communicates. Not necessarily the person typing.
- **Operator**: runs the safe commands.
- **Communicator**: status updates to stakeholders and users.
- **Scribe**: timeline and actions.

For a small team one person can hold several roles, but they must be named.

## Timeline discipline

Record timestamps for: first symptom, alert, acknowledgement, hypotheses, actions, recovery, all-clear. Reconstructing from memory later is unreliable and hides the real cause.

## Post-incident review

- What happened, in user terms, and for how long?
- What was the actual cause, not the first plausible one?
- How many messages were delayed, lost, duplicated or replayed?
- What detected it, and what should have detected it sooner?
- What safe action worked, what made it worse?
- Which alert was noise, which was missing?
- What will change: code, config, capacity, runbook, test, ownership?
- Are the follow-ups owned and dated?

Avoid blame. The goal is a more resilient pipeline, not a person.

## Common upgrade and incident mistakes

- Upgrading broker and client together without a rollback.
- Combining an upgrade with a topology change.
- Assuming the newest version is installed instead of checking.
- Purging or resetting offsets to restore a dashboard.
- Replaying a DLQ before proving idempotency.
- No capacity headroom, so a normal burst becomes an incident.
- A runbook with no destructive-action approval path.
