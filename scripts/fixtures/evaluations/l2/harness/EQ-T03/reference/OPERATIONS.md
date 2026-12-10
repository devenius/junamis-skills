# Catalog search operations

## Index lifecycle

The stable index names are aliases:

| Alias | Physical index |
|---|---|
| `idx:product` | `idx:product:v2` |
| `idx:product:vector` | `idx:product:vector:v1` |

Bootstrap (safe to repeat):

```bash
REDIS_URL=redis://127.0.0.1:6379 node scripts/bootstrap-index.js
```

The script creates a missing physical index, repoints the alias, and prints
`FT.INFO` for both aliases. It never drops an index.

## Schema change or rebuild

1. Bump `INDEX_VERSION` (or `VECTOR_INDEX_VERSION`) in `src/index-bootstrap.js`.
2. Run the bootstrap script. The new index backfills from existing keys while
   the alias still serves the old index.
3. Compare `FT.INFO` document counts and run the query tests.
4. Repoint the alias by running the bootstrap again; the alias update is the
   cutover.
5. Keep the previous index until the rollback window closes, then
   `FT.DROPINDEX idx:product:v<old>` (without `DD`; documents are the source of
   truth).

Rollback is the same procedure with the previous version number.

## Cache

- Entries are namespaced by a generation counter (`cache:catalog:generation`).
- A write deletes the tracked entries of the current generation and increments
  the counter. Old generations are also bounded by TTL.
- TTL is 30 s plus up to 5 s of jitter. A missed invalidation is therefore
  visible for at most the TTL, not forever.
- A rebuild lease (`...:lock`, 2 s) coalesces concurrent misses. A crashed
  holder delays a reader for at most 500 ms before it recomputes.

## Redis restart / reconnect

The client reconnects with node-redis defaults. After a restart:

1. `docker compose ps` shows Redis healthy.
2. `curl -fsS http://127.0.0.1:8080/healthz` returns `{"ok":true}`.
3. The next `GET /products` repopulates the cache; entries that survived are
   still TTL-bounded.

If Redis was started without persistence, the cache is empty and the index is
rebuilt by the next bootstrap. Nothing serves a value past its TTL.

## Signals to watch

- `FT.INFO` `hash_indexing_failures` should be 0; anything else is a schema
  mismatch.
- Cache hit ratio, lock wait fallbacks and Redis latency.
- `indexing` / `percent_indexed` while a new index backfills.
