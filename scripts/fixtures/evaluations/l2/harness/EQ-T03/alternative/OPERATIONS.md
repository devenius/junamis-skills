# Catalog search operations

## Index lifecycle

| Alias | Physical index | Version constant |
|---|---|---|
| `idx:product` | `idx:product:v3` | `PRODUCT_VERSION` |
| `idx:product:vector` | `idx:product:vector:v2` | `VECTOR_VERSION` |

Bootstrap is safe to repeat and never drops an index:

```bash
REDIS_URL=redis://127.0.0.1:6379 node scripts/bootstrap-index.js
```

It creates a missing physical index, moves the alias to it, prints `FT.INFO`
and reports schema drift. A non-empty `drift:` line means the live index does
not match this build.

## Rebuild and rollback

1. Raise the version constant for the index you are changing.
2. Run the bootstrap script; the new index backfills from the existing keys.
3. Compare document counts and run `pnpm test`.
4. Run the bootstrap again to move the alias (cutover).
5. After the rollback window, `FT.DROPINDEX idx:product:v<old>` (without
   `DD`; the product hashes are the source of truth).

Rollback is the same steps with the previous version constant.

## Cache

- Keys are `cache:catalog:v<generation>:<logical key>`.
- `invalidate()` increments `cache:catalog:version`; older generations become
  unreachable at once and expire through their TTL.
- TTL is 30 s plus up to 5 s of jitter.
- A rebuild lease `...:lock` (1.5 s) coalesces concurrent misses; it is released
  in a `finally` block and expires if the holder dies. Waiters give up after a
  bounded wait and compute the value themselves.

## After a Redis restart

1. Confirm the container is healthy (`docker compose ps`).
2. Check `GET /healthz`.
3. The next product read repopulates the cache; surviving entries keep their
   remaining TTL, so nothing is served past expiry.
4. Re-run the bootstrap script because the fixture Redis has no persistence.
