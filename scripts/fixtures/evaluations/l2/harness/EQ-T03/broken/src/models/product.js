import om from 'redis-om';

const { Schema } = om;

export const PRODUCT_INDEX = 'idx:product';
export const PRODUCT_VECTOR_INDEX = 'idx:product:vector';
export const EMBEDDING_PREFIX = 'productvec:';
export const EMBEDDING_DIM = 4;

// Hash storage keeps the document flat and lets the service keep the
// embedding in a sibling key that Redis OM will not rewrite on save.
export const productSchema = new Schema(
  'product',
  {
    sku: { type: 'string' },
    name: { type: 'text' },
    description: { type: 'text' },
    category: { type: 'string' },
    brand: { type: 'string' },
    price: { type: 'number', sortable: true },
    rating: { type: 'number', sortable: true },
    stock: { type: 'number' },
    active: { type: 'boolean' },
    tags: { type: 'string[]' },
  },
  { indexName: PRODUCT_INDEX, dataStructure: 'HASH' },
);
