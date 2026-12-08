# Failover and regions

## Recovery strategies

Ordered from cheapest and slowest to most expensive and fastest. Choose the cheapest that meets the RPO/RTO.

| Strategy | RPO | RTO | What runs in the standby | Main cost |
|---|---|---|---|---|
| Backup and restore | Backup interval | Hours | Nothing | Storage and restore tooling |
| Pilot light | Near backup | Tens of minutes to hours | Data and core config only | Small always-on footprint |
| Warm standby | Replication lag | Minutes to an hour | A scaled-down full stack | Reduced duplicate capacity |
| Multi-site active-active | Near zero to seconds | Near zero | Full stack serving traffic | Consistency, conflict handling, double operations |

Active-active is not automatically better. It moves complexity from recovery into normal operation: conflict resolution, data locality, double the on-call surface and higher steady-state cost.

## Zone versus region

- A **zone** failure (power, network, one data centre) is common and cheap to survive with multi-zone deployment.
- A **region** failure is rarer but usually requires a second data copy and a second control plane.
- A multi-zone design is not region DR. Say which failure domain the design covers, explicitly.

## Failover triggers

A trigger must be a signal that is trustworthy during the event, not just during normal times.

- Herd signals: sustained user-facing error ratio or latency across more than one zone, a provider status event, loss of control-plane access.
- Bad signals: a single health check, one metric spike, a dependency that is merely slow, or an alert that fires on every deploy.
- Require a minimum duration and cross-check from a second source before automatic promotion.
- Distinguish **failover** (traffic and role move) from **evacuation** (traffic moves, data stays) and from **degradation** (serve less).

## Decision authority

Name:

- who may **declare** a disaster (and who may not),
- who may **authorise** promotion of a database or a write-role move,
- who may **shift traffic**,
- who may **abort** and return,
- who **communicates** with customers and regulators.

Write the names and the out-of-hours escalation path into the runbook. When authority is unclear, people wait, and the RTO is consumed by waiting.

## Split brain and quorum

Two sites accepting writes is worse than one site down.

- Use a quorum or consensus system where possible; a leader lease or fencing token prevents the old primary from writing after promotion.
- Fence the old primary (revoke credentials, network or storage) before promoting the new one.
- If you cannot guarantee a single writer, choose availability or consistency deliberately and record the choice.
- After any ambiguous failover, reconcile before resuming writes. Never merge two divergent write histories blindly.

## In-flight work

Failover loses or duplicates work in progress:

- Transactions not yet committed are lost; that loss counts against RPO.
- Retried requests may duplicate side effects: payments, emails, messages. Idempotency keys and a reconciliation job belong in the plan.
- Queues may be drained twice or have poison messages. Decide whether to replay, skip or quarantine.

## Capacity in the standby

The standby must carry the load the primary was carrying, or the failover merely moves the outage.

- Size for peak, not average, or define load shedding and feature degradation.
- Check autoscaling quotas, instance limits and warm pools; quota increases often need a support request.
- Warm the caches or plan for a cold-start surge.
- Verify connection pools and downstream rate limits against the combined load.

## Configuration, secrets and dependencies

A standby that runs old configuration is a trap.

- Keep the standby deployable from the same pipeline and artifact; verify its version regularly.
- Replicate secrets and keys, or escrow them where the disaster plan says.
- Check identity provider, DNS, certificates, private link, firewall rules and third-party allowlists in the standby.
- Compare security configuration; do not promote a weaker environment into production.

## Failback

The return is harder than the trip.

1. Decide that the primary is healthy, not merely reachable.
2. Reconcile data: identify the authoritative copy, replay or merge, and resolve conflicts with an owner.
3. Re-establish replication in the reverse direction and let it catch up.
4. Plan a maintenance window and a rollback if failback fails.
5. Verify capacity and dependencies in the restored primary.
6. Shift traffic gradually, with a watch period, not all at once.
7. Record the reconciliation and the final authoritative state.

If failback is not planned, say so. A permanent asymmetric deployment is a legitimate outcome only when it is chosen and recorded.

## Topology review checklist

- Which failure domains does this cover: process, instance, zone, region, provider, data corruption, operator error?
- What is the RPO and RTO per domain, and who approved it?
- Is there a single control plane or identity dependency shared by both sites?
- What is the cost of the standby at the current scale?
- Has failover and failback each been exercised, and when?
