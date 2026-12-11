import om from 'redis-om';
import {
  EMBEDDING_DIM,
  EMBEDDING_PREFIX,
  PRODUCT_VECTOR_INDEX,
  productSchema,
} from './models/product.js';

const { EntityId, Repository } = om;

const SORTABLE = new Set(['price', 'rating']);
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;
const MAX_KNN = 20;

function present(entity) {
  const product = {};
  for (const key of Object.keys(entity)) product[key] = entity[key];
  product.id = entity[EntityId];
  return product;
}

function isPresent(entity) {
  return entity !== null && entity !== undefined && Object.keys(entity).length > 0;
}

async function saveEmbedding(client, id, embedding) {
  const vector = new Float32Array(embedding);
  await client.hSet(EMBEDDING_PREFIX + id, {
    embedding: Buffer.from(vector.buffer),
    embedding_json: JSON.stringify(embedding),
  });
}

function buildSearch(repository, { category, brand, minPrice, maxPrice, sortBy, direction }) {
  const filters = [];
  if (category !== undefined && category !== null) filters.push(`@category:{${category}}`);
  if (brand !== undefined && brand !== null) filters.push(`@brand:{${brand}}`);
  if (minPrice !== undefined && minPrice !== null) filters.push(`@price:[${Number(minPrice)} +inf]`);
  if (maxPrice !== undefined && maxPrice !== null) filters.push(`@price:[-inf ${Number(maxPrice)}]`);

  let search = filters.length > 0 ? repository.searchRaw(filters.join(' ')) : repository.search();
  if (sortBy !== undefined && sortBy !== null) {
    if (!SORTABLE.has(sortBy)) throw new Error(`unsupported sort field: ${sortBy}`);
    search = search.sortBy(sortBy, direction === 'DESC' ? 'DESC' : 'ASC');
  }
  return search;
}

export function createCatalog(client) {
  const repository = new Repository(productSchema, client);

  return {
    async save(product) {
      const { id, embedding, ...fields } = product;
      if (!id) throw new Error('product.id is required');
      await repository.save(id, fields);
      if (embedding) await saveEmbedding(client, id, embedding);
      return { id, ...fields };
    },

    async get(id) {
      const entity = await repository.fetch(id);
      return isPresent(entity) ? present(entity) : null;
    },

    async update(id, patch) {
      const current = await repository.fetch(id);
      if (!isPresent(current)) return null;
      const { embedding, id: _ignored, ...fields } = patch;
      const merged = { ...present(current), ...fields };
      delete merged.id;
      const saved = await repository.save(id, merged);
      if (embedding) await saveEmbedding(client, id, embedding);
      return present(saved);
    },

    async remove(id) {
      await repository.remove(id);
      await client.del(EMBEDDING_PREFIX + id);
    },

    async search({ category, brand, minPrice, maxPrice, sortBy, direction, page = 1, pageSize = DEFAULT_PAGE_SIZE } = {}) {
      const safePage = Math.max(1, Number(page) || 1);
      const safeSize = Math.min(Math.max(1, Number(pageSize) || DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
      const params = { category, brand, minPrice, maxPrice, sortBy, direction };
      const [entities, total] = await Promise.all([
        buildSearch(repository, params).page(safePage * safeSize, safeSize),
        buildSearch(repository, params).count(),
      ]);
      if (entities.length === 0 && category) {
        // Fallback for a filter the index did not match.
        const items = [];
        for (const key of await client.keys('product:*')) {
          const product = await this.get(key.slice('product:'.length));
          if (product?.category === category) items.push(product);
        }
        return { page: safePage, pageSize: safeSize, total: items.length, items };
      }
      return { page: safePage, pageSize: safeSize, total, items: entities.map(present) };
    },

    async similar(id, k = 3) {
      const size = Math.min(Math.max(1, Number(k) || 1), MAX_KNN);
      const raw = await client.hGet(EMBEDDING_PREFIX + id, 'embedding_json');
      if (!raw) return [];
      const embedding = new Float32Array(JSON.parse(raw));
      const result = await client.ft.search(
        PRODUCT_VECTOR_INDEX,
        '*=>[KNN $k @embedding $vector AS score]',
        {
          PARAMS: { k: size, vector: Buffer.from(embedding.buffer) },
          SORTBY: { BY: 'score', DIRECTION: 'ASC' },
          LIMIT: { from: 0, size },
          DIALECT: 2,
          RETURN: ['score'],
        },
      );
      return result.documents.map((document) => ({
        id: document.id.slice(EMBEDDING_PREFIX.length),
        score: Number(document.value.score),
      }));
    },
  };
}

export async function getProduct(client, id) {
  return createCatalog(client).get(id);
}
