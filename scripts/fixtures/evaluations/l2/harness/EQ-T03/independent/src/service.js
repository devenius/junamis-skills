import { createCache } from './cache.js';
import { createCatalog } from './catalog.js';

const catalogs = new WeakMap();
const caches = new WeakMap();

function catalogFor(client) {
  if (!catalogs.has(client)) catalogs.set(client, createCatalog(client));
  return catalogs.get(client);
}

function cacheFor(client) {
  if (!caches.has(client)) caches.set(client, createCache(client));
  return caches.get(client);
}

function keyFor(params) {
  return JSON.stringify([
    params.category ?? null,
    params.brand ?? null,
    params.minPrice ?? null,
    params.maxPrice ?? null,
    params.sortBy ?? null,
    params.direction ?? 'ASC',
    params.page ?? 1,
    params.pageSize ?? 10,
  ]);
}

export async function searchProducts(client, params = {}) {
  return cacheFor(client).getOrLoad(keyFor(params), () => catalogFor(client).search(params));
}

export async function changeProduct(client, id, patch) {
  const updated = await catalogFor(client).update(id, patch);
  if (updated) await cacheFor(client).invalidate();
  return updated;
}
