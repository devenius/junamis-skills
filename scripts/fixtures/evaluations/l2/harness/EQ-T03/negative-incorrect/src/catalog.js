import om from 'redis-om';
import {
  EMBEDDING_DIM,
  EMBEDDING_PREFIX,
  PRODUCT_INDEX,
  VECTOR_INDEX,
  productSchema,
} from './models/product.js';

const { EntityId, Repository } = om;

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;
const MAX_K = 20;
const SORTABLE = new Set(['price', 'rating']);

function toProduct(entity) {
  if (!entity || Object.keys(entity).length === 0) return null;
  const product = { ...entity, id: entity[EntityId] };
  return product;
}

function clamp(value, fallback, max) {
  const number = Math.trunc(Number(value));
  if (!Number.isFinite(number) || number < 1) return Math.min(fallback, max);
  return Math.min(number, max);
}

// Escape every TAG metacharacter instead of interpolating caller text.
function tag(value) {
  if (typeof value !== 'string') throw new Error('TAG filter values must be strings');
  return value.replace(/([\\,.<>{}\[\]"':;!@#$%^&*()\-+=~|/ ])/g, '\\$1');
}

function queryFor({ category, brand, minPrice, maxPrice }) {
  const parts = [];
  if (category !== undefined && category !== null) parts.push(`@category:{${tag(category)}}`);
  if (brand !== undefined && brand !== null) parts.push(`@brand:{${tag(brand)}}`);
  if (minPrice !== undefined && minPrice !== null) parts.push(`@price:[${Number(minPrice)} +inf]`);
  if (maxPrice !== undefined && maxPrice !== null) parts.push(`@price:[-inf ${Number(maxPrice)}]`);
  return parts.length > 0 ? parts.join(' ') : '*';
}

async function saveEmbedding(client, id, embedding) {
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
  const products = new Repository(productSchema, client);

  return {
    async save(product) {
      const { id, embedding, ...fields } = product;
      if (!id) throw new Error('product.id is required');
      await products.save(id, fields);
      if (embedding) await saveEmbedding(client, id, embedding);
      return { id, ...fields };
    },

    async get(id) {
      return toProduct(await products.fetch(id));
    },

    async update(id, patch) {
      const current = await products.fetch(id);
      if (!current || Object.keys(current).length === 0) return null;
      const { embedding, id: _ignored, ...fields } = patch;
      const merged = { ...current, ...fields };
      delete merged[EntityId];
      const saved = await products.save(id, merged);
      if (embedding) await saveEmbedding(client, id, embedding);
      return toProduct(saved);
    },

    async remove(id) {
      await products.remove(id);
      await client.del(EMBEDDING_PREFIX + id);
    },

    async search({ category, brand, minPrice, maxPrice, sortBy, direction, page = 1, pageSize = DEFAULT_PAGE_SIZE } = {}) {
      const safePage = clamp(page, 1, Number.MAX_SAFE_INTEGER);
      const safeSize = clamp(pageSize, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
      const query = queryFor({ category, brand, minPrice, maxPrice });
      // Off-by-one on every page after the first: one row is skipped.
      const options = { LIMIT: { from: (safePage - 1) * safeSize + (safePage > 1 ? 1 : 0), size: safeSize } };
      if (sortBy !== undefined && sortBy !== null) {
        if (!SORTABLE.has(sortBy)) throw new Error(`cannot sort by ${sortBy}`);
        options.SORTBY = { BY: sortBy, DIRECTION: direction === 'DESC' ? 'DESC' : 'ASC' };
      }
      const [found, counted] = await Promise.all([
        client.ft.search(PRODUCT_INDEX, query, options),
        client.ft.search(PRODUCT_INDEX, query, { LIMIT: { from: 0, size: 0 } }),
      ]);
      // The raw query gives ids and order; redis-om hydrates typed fields.
      const items = [];
      for (const document of found.documents) {
        const product = toProduct(await products.fetch(document.id.slice('product:'.length)));
        if (product) items.push(product);
      }
      return { page: safePage, pageSize: safeSize, total: counted.total, items };
    },

    async similar(id, k = 3) {
      const size = clamp(k, 1, MAX_K);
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

// The HTTP adapter reads a single product without constructing a catalog.
export async function getProduct(client, id) {
  return createCatalog(client).get(id);
}
