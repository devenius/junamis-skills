# Consistency and limits

## When to load this reference

Load when a read is stale, a write seems lost, a consumer sees duplicates, or you need the documented consistency behavior before designing a data flow.

## Consistency summary

| Product | Model | What it means |
|---|---|---|
| KV | Eventually consistent | Writes go to central stores; caches elsewhere can be stale for ~60 seconds or more. Negative lookups are cached. |
| R2 | Strongly consistent for object operations | Read-after-write, metadata, delete and list see the latest state globally. IAM changes can lag up to a minute. Public-domain caching relaxes what clients see. |
| D1 | Sequential within a Sessions API session; otherwise replica lag possible | Writes go to the primary. Read replicas are asynchronously updated. A bookmark guarantees "at least as up to date". |
| Queues | At-least-once delivery | A message can be delivered more than once; order is not a global guarantee. |
| Durable Objects | Strongly consistent per object | One object serializes its operations; storage is transactional. Across objects there is no shared transaction. |

## Design consequences

- **Read-after-write:** do not put the authoritative value in KV. Use Durable Objects or D1 with a session, or read the value back from the same location and accept the caveat.
- **Sessions:** create a D1 session per logical user flow, pass the bookmark between requests, and use `first-primary` when the latest data is required.
- **Idempotency:** give Queue messages a stable ID and make the consumer's side effect safe to repeat. Keep a dead-letter queue.
- **Coordination:** route writes for one key through one Durable Object when you need serialization, then optionally project to KV for fast reads.
- **Cache on top of storage:** R2's strong consistency does not survive a CDN cache. Purge or set TTL deliberately.

## Limits to check

The numbers change; read the product's own limits page at use time.

| Product | Limit areas to verify |
|---|---|
| KV | Key and value size, namespace count, reads/writes per second per key, list results, storage |
| R2 | Object size, multipart rules, requests, storage, bucket count, operations classes |
| D1 | Database size, query duration, rows per query, bound parameters, databases per account, concurrent connections |
| Queues | Message size, batch size, retention, retries, consumers per queue, throughput |
| Durable Objects | Storage per object, request size, duration, SQLite versus legacy KV backend, alarms |
| Workers (global) | CPU time, memory, subrequests, startup time, Worker size |

## Working with limits

1. Record current usage and the limit value from the official page.
2. Estimate growth and the point at which the design breaks.
3. Decide the behavior at the limit: reject, queue, shard, archive or alert.
4. Test the failure path, not only the happy path.
5. Re-check before a launch; a limit that was comfortable six months ago may not be.

## Anti-assumptions

- "It is globally consistent" - check which operations, and whether a cache sits in front.
- "The queue delivers once" - it does not; design for duplicates.
- "The object is deleted" - a cached public URL may still serve it.
- "The replica has my write" - only a session bookmark guarantees it.
- "The limit is N" - unless you read it today, you do not know.
