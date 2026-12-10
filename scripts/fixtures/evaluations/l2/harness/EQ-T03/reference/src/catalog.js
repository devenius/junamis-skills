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
  if (!Array.isArray(embedding) || embedding.length !== EMBEDDING_DIM) {
    throw new Error(`embedding must be an array of ${EMBEDDING_DIM} numbers`);
  }
  const vector = new Float32Array(embedding);
  await client.hSet(EMBEDDING_PREFIX + id, {
    embedding: Buffer.from(vector.buffer),
    embedding_json: JSON.stringify(embedding),
  });
}

// Redis OM escapes most TAG punctuation but not '*'. Reject it rather than
// letting it change the shape of the query.
function tagValue(field, value) {
  if (typeof value !== 'string' || value.length > 200) {
    throw new Error(`${field} must be a string of at most 200 characters`);
  }
  if (value.includes('*')) throw new Error(`${field} must not contain '*'`);
  return value;
}

function buildSearch(repository, { category, brand, minPrice, maxPrice, sortBy, direction }) {
  let search = repository.search();
  if (category !== undefined && category !== null) search = search.where('category').equals(tagValue('category', category));
  if (brand !== undefined && brand !== null) search = search.where('brand').equals(tagValue('brand', brand));
  if (minPrice !== undefined && minPrice !== null) search = search.where('price').gte(Number(minPrice));
  if (maxPrice !== undefined && maxPrice !== null) search = search.where('price').lte(Number(maxPrice));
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
        buildSearch(repository, params).page((safePage - 1) * safeSize, safeSize),
        buildSearch(repository, params).count(),
      ]);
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
          PARAMS: { k: size + 1, vector: Buffer.from(embedding.buffer) },
          SORTBY: { BY: 'score', DIRECTION: 'ASC' },
          LIMIT: { from: 0, size: size + 1 },
          DIALECT: 2,
          RETURN: ['score'],
        },
      );
      return result.documents
        .map((document) => ({
          id: document.id.slice(EMBEDDING_PREFIX.length),
          score: Number(document.value.score),
        }))
        .filter((item) => item.id !== id)
        .slice(0, size);
    },
  };
}

// Compatibility helper for the HTTP adapter's single-product route.
export async function getProduct(client, id) {
  return createCatalog(client).get(id);
}
