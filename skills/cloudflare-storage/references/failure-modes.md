# Failure modes

## When to load this reference

Load when data is missing, stale, duplicated, exposed or growing uncontrolled, or before a destructive storage change.

## Stale or missing reads

- **KV read-after-write:** the value is not visible elsewhere. Move authority to Durable Objects or D1, or accept and document the staleness.
- **Negative lookup cached:** a key created after a miss may stay invisible until cache TTL. Use a different key or wait, and do not rely on immediate creation.
- **D1 replica lag:** use the Sessions API with a bookmark, or start the session with `first-primary`.
- **R2 public cache:** a deleted or replaced object is still served. Purge and shorten the TTL.

## Lost or duplicated writes

- **Queue redelivery:** at-least-once means duplicates. Add an idempotency key and unique constraints.
- **Non-atomic read-modify-write in KV:** two writers lose an update. Route through a Durable Object or a transactional store.
- **Cross-product write:** R2 succeeds and D1 fails (or vice versa). Record intent, reconcile with a job, and prefer an idempotent order.
- **Migration halfway:** keep the old resource, write a reconciliation step, and do not delete until verified.

## Hot spots and limits

- **Hot Durable Object:** one object handles all traffic. Shard by tenant, key or region.
- **D1 write saturation:** one primary takes all writes. Batch, queue, or move heavy analysis elsewhere.
- **KV per-key write rate:** spread keys or move to Durable Objects.
- **Queue backlog:** consumers are slower than producers or failing. Check retries, consumer concurrency and dead letters.
- **Limit reached:** decide reject, queue, archive or shard; do not silently drop data.

## Exposure

- Public R2 bucket with private content.
- A binding that reaches every tenant's data.
- Secrets in KV values or object metadata.
- A preview environment sharing production namespaces.

Recovery: remove public access, rotate secrets, scope the binding, separate environments, and check access logs for what was read.

## Destructive mistakes

- Dropped table, deleted bucket, purged namespace, drained queue.
- Recovery: stop writes first, then restore from the verified backup or Time Travel, then read the data back and compare. Record the recovery point and the gap.
- Prevention: confirmation, soft delete or versioning, least-privilege tokens, and no production credentials in tests.

## Uncontrolled growth

- No lifecycle policy, logs stored forever, or objects with no owner.
- Recovery: classify, add lifecycle rules, delete by policy with approval, and assign an owner.

## Reporting

State the product, resource ID, time, evidence, last known good data, and the recovery action taken. Mark anything unverified. Never claim a restore or migration succeeded without reading the result back.
