import {
  EMBEDDING_DIM,
  EMBEDDING_PREFIX,
  PRODUCT_INDEX,
  VECTOR_INDEX,
} from './models/product.js';

// The physical index name embeds the schema version; the alias is stable.
export const PRODUCT_VERSION = 3;
export const VECTOR_VERSION = 2;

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

const DEFINITIONS = [
  { alias: PRODUCT_INDEX, version: PRODUCT_VERSION, fields: PRODUCT_FIELDS, options: { ON: 'HASH', PREFIX: 'product:' } },
  { alias: VECTOR_INDEX, version: VECTOR_VERSION, fields: VECTOR_FIELDS, options: { ON: 'HASH', PREFIX: EMBEDDING_PREFIX } },
];

async function exists(client, name) {
  try {
    await client.ft.info(name);
    return true;
  } catch {
    return false;
  }
}

async function point(client, alias, target) {
  if (await exists(client, alias)) await client.ft.aliasUpdate(alias, target);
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
  const created = {};
  for (const definition of DEFINITIONS) {
    const physical = `${definition.alias}:v${definition.version}`;
    if (!(await exists(client, physical))) {
      await client.ft.create(physical, definition.fields, definition.options);
      log(`created ${physical}`);
    }
    await point(client, definition.alias, physical);
    created[definition.alias] = physical;
  }
  return created;
}

export async function indexReport(client) {
  const report = {};
  for (const definition of DEFINITIONS) {
    const info = await client.ft.info(definition.alias);
    report[definition.alias] = {
      index: info.indexName ?? definition.alias,
      documents: info.numDocs,
      attributes: Object.fromEntries(
        (info.attributes ?? []).map((row) => [row.attribute ?? row.identifier, row.type]),
      ),
    };
  }
  return report;
}

/** Fields the live index is missing or exposes with the wrong type. */
export async function schemaDrift(client) {
  const drift = [];
  for (const definition of DEFINITIONS) {
    const info = await client.ft.info(definition.alias);
    const live = Object.fromEntries(
      (info.attributes ?? []).map((row) => [row.attribute ?? row.identifier, row.type]),
    );
    for (const [field, spec] of Object.entries(definition.fields)) {
      if (live[field] !== spec.type) drift.push(`${definition.alias}.${field}: ${live[field] ?? 'missing'} != ${spec.type}`);
    }
  }
  return drift;
}
