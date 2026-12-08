---
name: cloudflare-storage
description: "Select and operate Cloudflare's data services - KV, R2, D1, Queues and Durable Object storage - with their consistency models, limits, backup and recovery options, and cost drivers. Use when choosing where data or messages should live, when a read is stale or a write is lost, when designing for tenant isolation or point-in-time recovery, or when a storage change could affect production data."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloudflare
  category: infrastructure-devops
  kind: capability
---

# Cloudflare storage

## Purpose and activation

Outcome: a storage and messaging choice justified by access pattern, consistency requirement, size, durability, recovery and cost - plus the concrete limits and failure behavior that apply - before any data is written or migrated.

Activate when:

- You must choose between KV, R2, D1, Queues or Durable Objects for a workload.
- A read is stale, a write is not visible, or a consumer processes a message twice.
- You are designing tenant separation, retention, backup or point-in-time recovery.
- A migration, deletion, schema change or retention change could affect production data.
- Cost is dominated by storage, reads, writes, egress or Durable Object duration and the trade-off must be explained.

## When not to use

- **The task is DNS, TLS, cache, WAF, tunnel or load balancing.** Use `cloudflare-network`.
- **The task is runtime APIs, bindings, `wrangler` config, compatibility dates or deployment.** Use `cloudflare-workers`; storage choice comes first.
- **The task is account, zone or token structure.** Use `cloudflare`.
- **The task is the SQL engine itself, indexes, query plans or Postgres internals.** Use `database*`; D1's SQLite semantics are one input.
- **The task is message-queue architecture in general.** Use `message-queues-design` (planned); Queues is one implementation.
- **The task is application-level authorization over stored data.** Use `authentication-authorization`; this skill covers access policy at the storage boundary only.
- **A destructive operation is requested without confirmation or backup.** Stop and require both.

## Project discovery

Cloudflare storage products have different consistency, limits and recovery models, and the numbers change. Record the actual state and re-check the product pages.

| Area | What to find |
|---|---|
| Data inventory | What data exists, classification, size, growth rate, access pattern (read-heavy, write-heavy, large objects, relational, coordinated). |
| Product and binding | Which of KV, R2, D1, Queues or Durable Objects holds it, the namespace/bucket/database ID, and which Worker bindings reach it. |
| Consistency need | Must a read see the latest write? Within one session? Globally? What happens if it is stale for up to a minute? |
| Access pattern | Read/write ratio, key cardinality, object size, query shape, transaction need, concurrency. |
| Durability and recovery | Retention, versioning, backups, point-in-time recovery, deletion protection, and the tested restore procedure. |
| Limits | Current usage against the product's documented limits: value size, row size, object size, message size, storage, requests, duration. |
| Environments | Production, staging and preview namespaces; whether they are separate or share an ID; tenant isolation strategy. |
| Cost drivers | Reads, writes, storage, egress, operations, Durable Object duration; the billing owner. |
| Acceptance | The measurable outcome, latency or consistency target, and the migration or rollback plan. |

## Workflow

1. **Describe the data and the access pattern.** Write it down before naming a product: size, shape, read/write ratio, latency target, consistency requirement, retention.
2. **Pick the consistency class.** Strong (must read your write everywhere), sequential within a session, or eventually consistent (tolerant of up to ~60 seconds). This single decision eliminates most products.
3. **Select the product** using the table below. Prefer the simplest service that meets the consistency and access requirement.
4. **Check limits and failure behavior** on the product's limits page: max value or object size, requests, storage, throughput, and what happens at the limit.
5. **Design key/schema and access policy.** Tenant prefix, key naming, indexes, binding scope, and whether the Worker can reach another tenant's data.
6. **Design recovery before writing.** Retention, versioning, export, and a restore that has been tested - not a backup that merely exists.
7. **Plan the rollout.** Create the resource, bind it, migrate data with a reversible path, and keep the old resource until the new one is verified.
8. **Verify and report.** Exercise the real read/write/delete path in a non-production environment, then state evidence, limits observed, cost drivers and remaining risk.

### Selection table

| Need | Likely product | Why | Watch |
|---|---|---|---|
| Read-heavy config, flags, cached responses, small values | KV | Global low-latency reads | Eventually consistent; no transactions or atomic ops; cached negative lookups |
| Large unstructured objects, blobs, media, backups, data lakes | R2 | Object storage, S3-compatible, strong object consistency | IAM changes lag; cache can serve stale on public domains; bucket must be empty to delete |
| Relational data, SQL queries, per-tenant databases | D1 | SQLite SQL semantics, Time Travel, read replication | Writes go to the primary; replicas lag without Sessions API; single-primary throughput |
| Async work, buffering, fan-out, retries | Queues | Durable delivery with batching and dead letters | At-least-once delivery means idempotency; consumer wall time is bounded |
| Coordination, counters, chat rooms, per-entity state | Durable Objects | One globally named, single-threaded object with strongly consistent storage | Placement and duration cost; design to avoid hot objects; SQLite storage for new classes |

Decision shortlist:

- "Must be consistent and coordinated" -> Durable Objects.
- "Must query with SQL" -> D1 (or an external database via Hyperdrive).
- "Must store big files cheaply" -> R2.
- "Must be fast to read everywhere and tolerate staleness" -> KV.
- "Must happen later, reliably" -> Queues.

## Correctness, security and operations

**Correctness**

- KV is eventually consistent: changes are usually visible immediately at the writing location but can take up to 60 seconds or more elsewhere; negative lookups are cached too. Never use KV as the source of truth for a read-after-write flow.
- D1 with read replication is sequential only when using the Sessions API with a bookmark; without a session a replica may be arbitrarily behind. Writes always go to the primary.
- R2 object operations are strongly consistent, but IAM changes can take up to a minute and a public custom domain adds a cache that can serve a deleted or overwritten object.
- Queues deliver at least once. Consumers must be idempotent and handle retries and dead-letter routing.
- Durable Objects serialize work per object. That is the point, and also the scaling limit: one hot object is one bottleneck.

**Security**

- Tenant isolation belongs in the key/schema design and the binding scope, not only in application code.
- Do not expose a bucket publicly unless the content is meant to be public; prefer signed URLs or a Worker in front.
- Keep production, staging and preview data in separate resources. A shared namespace makes a test write a production write.
- Never print secrets or full object contents in a report. Check encryption and access policy at the storage boundary.
- Destructive operations - delete bucket, drop table, purge namespace, drain queue - require explicit confirmation and a verified backup.

**Operations and cost**

- Design retention and lifecycle up front; unbounded growth is the most common storage incident.
- Know each product's cost driver: KV reads, R2 storage and operations (egress is free on the documented paths), D1 rows read/written plus storage, Queues operations, Durable Object requests and duration. Do not quote prices; check the pricing pages.
- Monitor usage against limits and error rates per product.
- Keep an export path. Exit cost is a design property, not an afterthought.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| KV used for read-after-write | A just-written value is missing in another region | Move the authoritative write to Durable Objects or D1, or accept staleness explicitly |
| D1 replica lag | A write is acknowledged but a later read is stale | Use the Sessions API with a bookmark, or route the read to the primary |
| R2 stale public object | A deleted or replaced object is still served | Purge the cache; set a deliberate TTL; check whether the path is cached at all |
| Queue retries | The same message is processed twice | Make the consumer idempotent; inspect retries and the dead-letter queue |
| Hot Durable Object | One object throttles the whole feature | Shard by key; move aggregate work off the hot path |
| Runaway storage | Bill or quota grows without an owner | Add lifecycle/retention, delete by policy, assign an owner |
| Destructive mistake | Bucket/database/namespace lost | Stop writes, restore from the verified backup or Time Travel if available, record the gap |
| Binding overreach | A Worker reaches every tenant's data | Split bindings or enforce tenant checks at the data access layer |

When a restore is needed, state the last verified recovery point and what data may be lost. Do not claim a restore succeeded until the data is read back.

## Verification and completion criteria

```bash
wrangler kv namespace list
wrangler r2 bucket list
wrangler d1 list
wrangler queues list
wrangler deployments list          # ties a Worker version to the bindings it used
```

Complete when:

1. The data's access pattern and consistency requirement are stated, and the chosen product is justified against the alternatives.
2. The current limits, usage and failure behavior for that product are recorded from the official pages.
3. Key/schema, tenant isolation and binding scope are designed and reviewed.
4. Backup, retention and restore are defined, and a restore has been tested or is explicitly marked untested.
5. Cost drivers are named without quoting prices.
6. No destructive change was made without approval and a verified recovery path.
7. Remaining risk and the owner of the next action are written down.

## Related first-party skills

- `cloudflare`: family entry for account, zone and product classification.
- `cloudflare-workers`: binding syntax, runtime APIs and deployment for the Worker that uses the storage.
- `cloudflare-network`: when R2 is served through a cached public domain or the data path crosses the edge.
- `database`, `database-migrations`, `database-transactions`: schema, migration and transaction correctness beyond D1's basic semantics.
- `message-queues-design` (planned): delivery guarantees, idempotency and dead-letter design in general.
- `security`, `security-secrets`: data classification, encryption and secret handling.
- `devops-cost`: general cost reasoning when the storage bill is part of a larger FinOps question.

## External recommendations

None apply to this capability. Cloudflare's own agent guidance belongs to the family entry (`cloudflare-official` in `catalog/external-skills.yaml`); it is optional and never bundled. The first-party fallback is this skill and its references.

## Sources

- Cloudflare, Workers KV: https://developers.cloudflare.com/kv/ and How KV works: https://developers.cloudflare.com/kv/concepts/how-kv-works/ — opened 2026-12-08.
- Cloudflare, R2: https://developers.cloudflare.com/r2/ and Consistency model: https://developers.cloudflare.com/r2/reference/consistency/ — opened 2026-12-08.
- Cloudflare, D1: https://developers.cloudflare.com/d1/ and Global read replication: https://developers.cloudflare.com/d1/best-practices/read-replication/ — opened 2026-12-08.
- Cloudflare, Queues: https://developers.cloudflare.com/queues/ — opened 2026-12-08.
- Cloudflare, Durable Objects: https://developers.cloudflare.com/durable-objects/ — opened 2026-12-08.
- Cloudflare, Workers limits: https://developers.cloudflare.com/workers/platform/limits/ — opened 2026-12-08.

Product limits, consistency behavior and pricing change. No storage resource was created, written or deleted for this revision.

## Reference map

| File | Load when |
|---|---|
| [Storage selection](references/storage-selection.md) | You are choosing between KV, R2, D1, Queues and Durable Objects. |
| [Consistency and limits](references/consistency-and-limits.md) | A read is stale, a write is lost, or you need the documented consistency and limit behavior. |
| [Backup and cost](references/backup-and-cost.md) | You are designing retention, recovery, lifecycle or explaining the bill. |
| [Failure modes](references/failure-modes.md) | Data is missing, duplicated, hot, exposed or growing uncontrolled. |
| [Sources](references/sources.md) | You need the source register and the version caveats. |
