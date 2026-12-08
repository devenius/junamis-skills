# Backup and cost

## When to load this reference

Load when designing retention, backup and restore, lifecycle, or when explaining what drives a Cloudflare storage bill.

## Backup is not the same as durability

A managed service replicates data, but replication does not protect against deletion, a bad migration or an application bug. Ask:

- What is the recovery point objective (how much data may be lost)?
- What is the recovery time objective (how long may restore take)?
- Which mechanism provides point-in-time recovery for each product?
- Has a restore actually been performed and read back?

## Recovery mechanisms to check

| Product | Mechanism to verify |
|---|---|
| D1 | Time Travel point-in-time recovery (30 days at the time of writing), plus export |
| R2 | Object versioning or lifecycle configuration, plus copy/export to another location or account |
| KV | Export of keys and values; check whether versioning exists for the namespace |
| Queues | Dead-letter queue retention; a message is not a database row |
| Durable Objects | Storage export/backup strategy per object; SQLite dump where supported |

Do not promise a recovery mechanism the product does not document. Mark anything untested as untested, and record the last verified recovery point.

## Retention and lifecycle

- Define retention per data class: transient cache, user content, audit records, backups, messages.
- Automate deletion (R2 lifecycle rules, D1 cleanup jobs, KV expiry where supported) instead of relying on memory.
- Keep legal or audit holds out of the automatic path.
- Review growth monthly; unbounded growth is a slow incident.

## Cost drivers

Cost is a design property. Name the driver, not a number:

| Product | Main drivers |
|---|---|
| KV | Reads, writes, deletes, list operations, storage |
| R2 | Storage, Class A and Class B operations, retrieval; egress is a documented differentiator |
| D1 | Rows read, rows written, storage, databases beyond the included count |
| Queues | Messages and operations |
| Durable Objects | Requests, duration, storage, rows read/written for SQLite |

Cost levers:

- Cache reads where staleness is acceptable.
- Batch writes and use bulk operations.
- Set lifecycle rules for cold objects.
- Avoid per-request D1 queries that can be combined.
- Shard hot Durable Objects rather than paying for one overloaded object.
- Measure before optimizing; use the product analytics rather than intuition.

## Don't quote prices

Prices, included allowances and free-tier terms change. Route to the current Cloudflare pricing page for each product, or to `devops-cost` for general cost reasoning. Never put a remembered price in a report.

## Pre-change checklist for destructive work

1. Identify exactly what will be deleted or overwritten.
2. Take and verify a backup, or confirm a recovery point.
3. Get explicit approval from the owner.
4. Perform the smallest reversible step.
5. Read the data back.
6. Record what was done and what could not be verified.
