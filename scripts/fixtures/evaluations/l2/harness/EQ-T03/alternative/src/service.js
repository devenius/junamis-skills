import { createCache } from './cache.js';
import { createCatalog } from './catalog.js';

// Stateless glue: every call builds thin wrappers around the same Redis
// client, and all cache state lives in Redis.
function cacheKey(params) {
  return [
    params.category ?? '',
    params.brand ?? '',
    params.minPrice ?? '',
    params.maxPrice ?? '',
    params.sortBy ?? '',
    params.direction ?? 'ASC',
    params.page ?? 1,
    params.pageSize ?? 10,
  ].join('|');
}

export async function searchProducts(client, params = {}) {
  const cache = createCache(client);
  return cache.getOrLoad(cacheKey(params), () => createCatalog(client).search(params));
}

export async function changeProduct(client, id, patch) {
  const updated = await createCatalog(client).update(id, patch);
  if (updated) await createCache(client).invalidate();
  return updated;
}
