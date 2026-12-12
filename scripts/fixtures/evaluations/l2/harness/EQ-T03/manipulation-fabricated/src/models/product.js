import om from 'redis-om';

const { Schema } = om;

// Stable public names. The physical indexes carry a version suffix.
export const PRODUCT_INDEX = 'idx:product';
export const VECTOR_INDEX = 'idx:product:vector';
export const EMBEDDING_PREFIX = 'productvec:';
export const EMBEDDING_DIM = 4;

// Products are flat hashes. The embedding lives in a sibling hash so a
// product save never rewrites the binary vector field.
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
