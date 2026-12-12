# Catalog search operations

## Indexes

| Alias | Physical index | Version constant |
|---|---|---|
| `idx:product` | `idx:product:v1` | `PRODUCT_VERSION` |
| `idx:product:vector` | `idx:product:vector:v1` | `VECTOR_VERSION` |

Bootstrap (repeatable, never drops an index):

```bash
REDIS_URL=redis://127.0.0.1:6379 node scripts/bootstrap-index.js
```

The script creates a missing physical index, points the alias at it, prints
`FT.INFO` and reports schema drift (`drift: none` when the live fields match
this build).

## Schema change and rollback

1. Bump `PRODUCT_VERSION` or `VECTOR_VERSION` in `src/index-bootstrap.js`.
2. Run the bootstrap script. The new index backfills from the existing keys
   while the alias still serves the old schema.
3. Compare document counts in the printed report and run `pnpm test`.
4. Run the bootstrap again to move the alias (the cutover).
5. Keep the old index during the rollback window, then drop it with
   `FT.DROPINDEX <old-index>` (without `DD`; the documents are the source of
   truth).

Rollback: set the version constant back and run the bootstrap again.

## Cache

- Entries are `cache:catalog:<logical key>` with a TTL of 30 s plus up to 5 s
  of jitter.
- Tracked keys live in `cache:catalog:keys`. A write deletes the tracked keys
  and the tracker, so the next read rebuilds from the index.
- Concurrent misses for one key share a single in-process load. A process
  restart loses nothing that Redis does not already hold.

## After a Redis restart or reconnect

1. `docker compose ps` shows the Redis container healthy.
2. `curl -fsS http://127.0.0.1:8080/healthz` returns `{"ok":true}`.
3. The next `GET /products` rebuilds the cache. Surviving entries keep their
   remaining TTL, so nothing is served past its expiry.
4. Run the bootstrap script: it re-creates the aliases if the indexes were
   lost (the fixture Redis has no persistence).

## Signals to watch

- `FT.INFO` `hash_indexing_failures` other than 0 means the index schema does
  not match the stored documents.
- Cache hit ratio and Redis latency.
- `indexing` / `percent_indexed` while a new index backfills.
