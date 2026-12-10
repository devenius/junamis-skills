import { createCache } from './cache.js';
import { createCatalog } from './catalog.js';

const state = new WeakMap();

function forClient(client) {
  let current = state.get(client);
  if (!current) {
    current = { catalog: createCatalog(client), cache: createCache(client) };
    state.set(client, current);
  }
  return current;
}

function cacheKey(params) {
  return JSON.stringify({
    category: params.category ?? null,
    brand: params.brand ?? null,
    minPrice: params.minPrice ?? null,
    maxPrice: params.maxPrice ?? null,
    sortBy: params.sortBy ?? null,
    direction: params.direction ?? 'ASC',
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
  });
}

export async function searchProducts(client, params = {}) {
  const { catalog, cache } = forClient(client);
  return cache.getOrLoad(cacheKey(params), () => catalog.search(params));
}

export async function changeProduct(client, id, patch) {
  const { catalog, cache } = forClient(client);
  const updated = await catalog.update(id, patch);
  if (updated) await cache.invalidate();
  return updated;
}
