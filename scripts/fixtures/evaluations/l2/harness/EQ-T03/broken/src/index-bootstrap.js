import {
  EMBEDDING_DIM,
  EMBEDDING_PREFIX,
  PRODUCT_INDEX,
  PRODUCT_VECTOR_INDEX,
} from './models/product.js';

export const INDEX_VERSION = 2;
export const VECTOR_INDEX_VERSION = 1;

const PRODUCT_SCHEMA = {
  sku: { type: 'TAG' },
  name: { type: 'TEXT' },
  description: { type: 'TEXT' },
  category: { type: 'TAG' },
  brand: { type: 'TAG' },
  price: { type: 'NUMERIC', SORTABLE: true },
  rating: { type: 'NUMERIC', SORTABLE: true },
  stock: { type: 'NUMERIC' },
  active: { type: 'TAG' },
  tags: { type: 'TAG', SEPARATOR: '|' },
};

const VECTOR_SCHEMA = {
  embedding: {
    type: 'VECTOR',
    ALGORITHM: 'HNSW',
    TYPE: 'FLOAT32',
    DIM: EMBEDDING_DIM,
    DISTANCE_METRIC: 'COSINE',
  },
};

export async function hasQueryEngine(client) {
  try {
    await client.ft._list();
    return true;
  } catch {
    return false;
  }
}

export async function bootstrapIndexes(client, { log = () => {} } = {}) {
  if (!(await hasQueryEngine(client))) {
    throw new Error('Redis Query Engine unavailable: start the pinned Redis 8 image');
  }

  for (const name of [PRODUCT_INDEX, PRODUCT_VECTOR_INDEX]) {
    try {
      await client.ft.dropIndex(name);
    } catch {
      // The index did not exist yet.
    }
  }

  await client.ft.create(PRODUCT_INDEX, PRODUCT_SCHEMA, { ON: 'HASH', PREFIX: 'product:' });
  log(`created ${PRODUCT_INDEX}`);
  await client.ft.create(PRODUCT_VECTOR_INDEX, VECTOR_SCHEMA, {
    ON: 'HASH',
    PREFIX: EMBEDDING_PREFIX,
  });
  log(`created ${PRODUCT_VECTOR_INDEX}`);

  return { productIndex: PRODUCT_INDEX, vectorIndex: PRODUCT_VECTOR_INDEX };
}

export async function indexReport(client) {
  const report = {};
  for (const name of [PRODUCT_INDEX, PRODUCT_VECTOR_INDEX]) {
    const info = await client.ft.info(name);
    report[name] = {
      index: info.indexName ?? name,
      documents: info.numDocs,
      attributes: Object.fromEntries(
        (info.attributes ?? []).map((attribute) => [attribute.attribute, attribute.type]),
      ),
    };
  }
  return report;
}
