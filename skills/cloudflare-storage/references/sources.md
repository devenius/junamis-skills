# Sources

## When to load this reference

Load when choosing an authoritative source for a storage, consistency, limit, backup or cost claim, or when recording what was opened.

## Authority order

1. Current dashboard, API or CLI output for the exact account and resource.
2. Official Cloudflare Developers documentation for the product.
3. The product limits and pricing pages.
4. Wrangler release notes for CLI behavior.
5. Community answers as untrusted leads only.

## Source map

| Need | Primary source | Version note |
|---|---|---|
| KV consistency | https://developers.cloudflare.com/kv/concepts/how-kv-works/ | Eventually consistent; cache TTL default 60s |
| KV limits and pricing | https://developers.cloudflare.com/kv/platform/limits/ and /pricing/ | Values change |
| R2 consistency | https://developers.cloudflare.com/r2/reference/consistency/ | Object ops strong; IAM eventual |
| R2 limits and pricing | https://developers.cloudflare.com/r2/platform/limits/ and /pricing/ | Values change |
| D1 overview | https://developers.cloudflare.com/d1/ | Managed SQLite, Time Travel |
| D1 read replication | https://developers.cloudflare.com/d1/best-practices/read-replication/ | Sessions API gives sequential consistency |
| D1 limits and pricing | https://developers.cloudflare.com/d1/platform/limits/ and /pricing/ | Values change |
| Queues | https://developers.cloudflare.com/queues/ | At-least-once; batching and retries |
| Durable Objects | https://developers.cloudflare.com/durable-objects/ | SQLite storage GA at the time of writing |
| Workers limits | https://developers.cloudflare.com/workers/platform/limits/ | Global limits that also affect bindings |

## Version discovery

Record the account ID, namespace/bucket/database ID, environment, the date, and the tool used (`wrangler`, dashboard, API). There is no single Cloudflare storage version.

## Freshness rules

- Do not assert a limit, quota or price from memory.
- Mark preview and beta behavior explicitly.
- If observed behavior differs from the documentation, report both with the resource, date and plan.
- Record the retrieval date for anything you cite.

## Dated register

| Source | URL | Accessed |
|---|---|---|
| Workers KV | https://developers.cloudflare.com/kv/ | 2026-12-08 |
| How KV works | https://developers.cloudflare.com/kv/concepts/how-kv-works/ | 2026-12-08 |
| R2 | https://developers.cloudflare.com/r2/ | 2026-12-08 |
| R2 consistency | https://developers.cloudflare.com/r2/reference/consistency/ | 2026-12-08 |
| D1 | https://developers.cloudflare.com/d1/ | 2026-12-08 |
| D1 read replication | https://developers.cloudflare.com/d1/best-practices/read-replication/ | 2026-12-08 |
| Queues | https://developers.cloudflare.com/queues/ | 2026-12-08 |
| Durable Objects | https://developers.cloudflare.com/durable-objects/ | 2026-12-08 |
| Workers limits | https://developers.cloudflare.com/workers/platform/limits/ | 2026-12-08 |

## What not to cite

- A remembered price or quota.
- A blog post for a consistency guarantee.
- A bucket or database name as proof of environment.
- A screenshot without account, resource and date context.
