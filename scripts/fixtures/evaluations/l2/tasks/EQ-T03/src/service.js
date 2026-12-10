import { getOrLoad } from './cache.js';
import { listByCategory, listProducts, updateProduct } from './catalog.js';

export async function searchProducts(client, { category, page = 1, pageSize = 10 } = {}) {
  const key = `products:${category ?? 'all'}:${page}:${pageSize}`;
  return getOrLoad(key, async () => {
    const all = category ? await listByCategory(client, category) : await listProducts(client);
    const start = (page - 1) * pageSize;
    return {
      page,
      pageSize,
      total: all.length,
      items: all.slice(start, start + pageSize),
    };
  });
}

export async function changeProduct(client, id, patch) {
  return updateProduct(client, id, patch);
}
