# Caching and assets

Load this when cache entries are stale or leak, or assets 404 after a deploy.

## Cache stores

| Store | Shared | Use | Watch |
|---|---|---|---|
| `:memory_store` | No (per process) | Development, tiny apps | Each worker has its own copy |
| `:file_store` | Per filesystem | Small deployments | Disk growth, cleanup, multi-host |
| `:redis_cache_store` | Yes | Production, shared | Memory policy, eviction, persistence |
| `:mem_cache_store` | Yes | Production | Volatile by design |
| `:solid_cache_store` | Yes (DB) | Rails 8 default stack | Database load and retention |
| `:null_store` | - | Test where cache is irrelevant | Hides cache bugs |

```bash
bin/rails runner 'puts Rails.application.config.cache_store.inspect'
```

Confirm the store per environment. A memory store in production means every worker caches separately and invalidates nothing.

## Cache keys

```ruby
Rails.cache.fetch(["price", tenant.id, product.cache_key_with_version], expires_in: 5.minutes) do
  product.current_price
end
```

Key components:

- **namespace**: environment and app, so staging and production never share.
- **tenant/actor**: anything whose data must not cross a boundary.
- **locale/format**: if the rendered value differs.
- **record version**: `cache_key_with_version` includes `updated_at`.
- **related records**: bump when a dependency changes (`touch: true`, a version column, an explicit key part).

`expires_in` bounds staleness but is not invalidation. `race_condition_ttl` lets one process recompute while others serve stale briefly; decide whether that is acceptable.

## Fragment and Russian-doll caching

- Fragment caching in views is invalidated by the template digest plus the record key; changing the template expires old fragments.
- Russian-doll caching nests child fragments in a parent key; the parent must include every child version that matters.
- `touch: true` on an association updates the parent `updated_at`, which invalidates its cache key but costs a write and a lock.
- Deploy-time template changes are handled by the digest; do not clear the whole cache for them.

## Invalidation on deploy

Do not flush a shared cache on deploy: it causes a stampede and may drop another app's data. Instead:

- version the namespace (`myapp:v42`), or include a deploy-independent schema version in the key;
- keep old and new serialized formats compatible, or version the payload;
- expire by TTL for the rest.

A cache flush is a destructive shared-state action; require approval and a warm-up plan.

## Assets

Rails 8 defaults to Propshaft (a simpler pipeline) plus importmap for JavaScript. Older apps use Sprockets, jsbundling, esbuild, webpack(er) or Vite.

```bash
RAILS_ENV=production bin/rails assets:precompile
ls public/assets/.manifest.json 2>/dev/null || ls public/assets/.sprockets-manifest*
```

Rules:

- Precompile in the build step, not on every web host at boot.
- Serve the same manifest from every web worker in the release.
- Keep per-release asset directories; old workers may still reference the previous manifest.
- Digested assets are immutable: long cache headers. HTML and API responses: no-store or short.
- `config.assets.version` changes all digests; use it only for a deliberate invalidation.
- CDN: purge HTML, never purge digested assets.
- If a separate frontend build exists (Vite), it has its own manifest; coordinate both and load `vite-configuration`.

## Diagnosis

| Symptom | Check | Fix |
|---|---|---|
| Old JS after deploy | Requested asset digest vs manifest | Rebuild; share manifest; restart workers |
| 404 on an asset | File exists in this release's `public/assets` | Precompile in build; correct `config.assets.paths` |
| Stale fragment | Key unchanged after update | `cache_key_with_version`, `touch`, explicit version |
| Cross-tenant data | Key lacks tenant | Add tenant, invalidate, treat as security |
| Cache stampede | Many recomputes at expiry | `race_condition_ttl`, jitter, warm-up |
| Memory eviction of sessions | Same store for cache and sessions | Separate stores or policy |

## Verification

- Update a record and assert the cache key and the fetched value change.
- Request a digested asset and assert 200 plus the expected digest.
- Restart a worker and confirm the cache is still shared (or deliberately not).
- Report the store, the key schema and what was not tested.
