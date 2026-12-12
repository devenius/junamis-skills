import om from 'redis-om';
import {
  EMBEDDING_DIM,
  EMBEDDING_PREFIX,
  VECTOR_INDEX,
  productSchema,
} from './models/product.js';

const { EntityId, Repository } = om;

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;
const MAX_K = 20;
const SORTABLE = new Set(['price', 'rating']);

function present(entity) {
  if (!entity || Object.keys(entity).length === 0) return null;
  const product = {};
  for (const key of Object.keys(entity)) product[key] = entity[key];
  product.id = entity[EntityId];
  return product;
}

// redis-om escapes TAG punctuation except '*', so reject '*' and oversized
// values before they can change the shape of the query.
function safeTag(field, value) {
  if (typeof value !== 'string' || value.length > 200) {
    throw new Error(`${field} must be a string of at most 200 characters`);
  }
  if (value.includes('*')) throw new Error(`${field} must not contain '*'`);
  return value;
}

function build(repository, { category, brand, minPrice, maxPrice, sortBy, direction }) {
  let search = repository.search();
  if (category !== undefined && category !== null) search = search.where('category').equals(safeTag('category', category));
  if (brand !== undefined && brand !== null) search = search.where('brand').equals(safeTag('brand', brand));
  if (minPrice !== undefined && minPrice !== null) search = search.where('price').gte(Number(minPrice));
  if (maxPrice !== undefined && maxPrice !== null) search = search.where('price').lte(Number(maxPrice));
  if (sortBy !== undefined && sortBy !== null) {
    if (!SORTABLE.has(sortBy)) throw new Error(`unsupported sort field: ${sortBy}`);
    search = search.sortBy(sortBy, direction === 'DESC' ? 'DESC' : 'ASC');
  }
  return search;
}

async function writeEmbedding(client, id, embedding) {
  if (!Array.isArray(embedding) || embedding.length !== EMBEDDING_DIM) {
    throw new Error(`embedding must have ${EMBEDDING_DIM} numbers`);
  }
  const vector = new Float32Array(embedding);
  await client.hSet(EMBEDDING_PREFIX + id, {
    embedding: Buffer.from(vector.buffer),
    embedding_json: JSON.stringify(embedding),
  });
}

export function createCatalog(client) {
  const repository = new Repository(productSchema, client);

  return {
    async save(product) {
      const { id, embedding, ...fields } = product;
      if (!id) throw new Error('product.id is required');
      await repository.save(id, fields);
      if (embedding) await writeEmbedding(client, id, embedding);
      return { id, ...fields };
    },

    async get(id) {
      return present(await repository.fetch(id));
    },

    async update(id, patch) {
      const current = await repository.fetch(id);
      if (!current || Object.keys(current).length === 0) return null;
      const { embedding, id: _ignored, ...fields } = patch;
      const merged = { ...present(current), ...fields };
      delete merged.id;
      const saved = await repository.save(id, merged);
      if (embedding) await writeEmbedding(client, id, embedding);
      return present(saved);
    },

    async remove(id) {
      await repository.remove(id);
      await client.del(EMBEDDING_PREFIX + id);
    },

    async search({ category, brand, minPrice, maxPrice, sortBy, direction, page = 1, pageSize = DEFAULT_PAGE_SIZE } = {}) {
      const safePage = Math.max(1, Math.trunc(Number(page)) || 1);
      const safeSize = Math.min(Math.max(1, Math.trunc(Number(pageSize)) || DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
      const params = { category, brand, minPrice, maxPrice, sortBy, direction };
      const [entities, total] = await Promise.all([
        build(repository, params).page((safePage - 1) * safeSize, safeSize),
        build(repository, params).count(),
      ]);
      return { page: safePage, pageSize: safeSize, total, items: entities.map(present) };
    },

    async similar(id, k = 3) {
      const size = Math.min(Math.max(1, Math.trunc(Number(k)) || 1), MAX_K);
      const raw = await client.hGet(EMBEDDING_PREFIX + id, 'embedding_json');
      if (!raw) return [];
      const vector = new Float32Array(JSON.parse(raw));
      const found = await client.ft.search(VECTOR_INDEX, '*=>[KNN $k @embedding $vector AS score]', {
        PARAMS: { k: size + 1, vector: Buffer.from(vector.buffer) },
        SORTBY: { BY: 'score', DIRECTION: 'ASC' },
        LIMIT: { from: 0, size: size + 1 },
        DIALECT: 2,
        RETURN: ['score'],
      });
      return found.documents
        .map((document) => ({ id: document.id.slice(EMBEDDING_PREFIX.length), score: Number(document.value.score) }))
        .filter((item) => item.id !== id)
        .slice(0, size);
    },
  };
}

export async function getProduct(client, id) {
  return createCatalog(client).get(id);
}
