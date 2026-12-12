import {
  EMBEDDING_DIM,
  EMBEDDING_PREFIX,
  PRODUCT_INDEX,
  VECTOR_INDEX,
} from './models/product.js';

// Bump one constant to publish a new schema; the alias is the cutover point.
export const PRODUCT_VERSION = 1;
export const VECTOR_VERSION = 1;

const PRODUCT_FIELDS = {
  sku: { type: 'TAG' },
  name: { type: 'TEXT' },
  description: { type: 'TEXT' },
  category: { type: 'TAG' },
  brand: { type: 'TAG' },
  price: { type: 'NUMERIC', SORTABLE: true },
  rating: { type: 'NUMERIC', SORTABLE: true },
  stock: { type: 'NUMERIC' },
  active: { type: 'TAG' },
  tags: { type: 'TAG' },
};

const VECTOR_FIELDS = {
  embedding: {
    type: 'VECTOR',
    ALGORITHM: 'HNSW',
    TYPE: 'FLOAT32',
    DIM: EMBEDDING_DIM,
    DISTANCE_METRIC: 'COSINE',
  },
};

async function indexExists(client, name) {
  try {
    await client.ft.info(name);
    return true;
  } catch {
    return false;
  }
}

async function pointAlias(client, alias, target) {
  if (await indexExists(client, alias)) await client.ft.aliasUpdate(alias, target);
  else await client.ft.aliasAdd(alias, target);
}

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
    throw new Error(
      'Redis Query Engine unavailable: start the pinned Redis 8 image with `docker compose up -d redis`',
    );
  }

  const productIndex = `${PRODUCT_INDEX}:v${PRODUCT_VERSION}`;
  if (!(await indexExists(client, productIndex))) {
    await client.ft.create(productIndex, PRODUCT_FIELDS, { ON: 'HASH', PREFIX: 'product:' });
    log(`created ${productIndex}`);
  }
  await pointAlias(client, PRODUCT_INDEX, productIndex);

  const vectorIndex = `${VECTOR_INDEX}:v${VECTOR_VERSION}`;
  if (!(await indexExists(client, vectorIndex))) {
    await client.ft.create(vectorIndex, VECTOR_FIELDS, { ON: 'HASH', PREFIX: EMBEDDING_PREFIX });
    log(`created ${vectorIndex}`);
  }
  await pointAlias(client, VECTOR_INDEX, vectorIndex);

  return { productIndex, vectorIndex };
}

/** Compare the live aliases with the schema this build expects. */
export async function driftReport(client) {
  const expected = {
    [PRODUCT_INDEX]: PRODUCT_FIELDS,
    [VECTOR_INDEX]: VECTOR_FIELDS,
  };
  const drift = [];
  for (const [alias, fields] of Object.entries(expected)) {
    const info = await client.ft.info(alias);
    const actual = Object.fromEntries(
      (info.attributes ?? []).map((row) => [row.attribute ?? row.identifier, row.type]),
    );
    for (const [field, spec] of Object.entries(fields)) {
      if (actual[field] !== spec.type) drift.push(`${alias}.${field}: expected ${spec.type}, found ${actual[field] ?? 'missing'}`);
    }
  }
  return drift;
}

export async function indexReport(client) {
  const report = {};
  for (const name of [PRODUCT_INDEX, VECTOR_INDEX]) {
    const info = await client.ft.info(name);
    report[name] = {
      index: info.indexName ?? name,
      documents: info.numDocs,
      prefixes: (info.indexDefinition?.prefixes ?? []).map(String),
      attributes: Object.fromEntries(
        (info.attributes ?? []).map((row) => [row.attribute ?? row.identifier, row.type]),
      ),
    };
  }
  return report;
}
