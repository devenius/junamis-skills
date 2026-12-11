import test from 'node:test';
import assert from 'node:assert/strict';
import { listByCategory } from '../src/catalog.js';

test('lists products in a category', async () => {
  const client = {
    keys: async () => ['product:1', 'product:2'],
    hGetAll: async (key) =>
      key === 'product:1'
        ? { name: 'Widget', category: 'widgets', price: '9.99', tags: 'red,small' }
        : { name: 'Gadget', category: 'gadgets', price: '19.99', tags: 'blue' },
  };

  const products = await listByCategory(client, 'widgets');

  assert.deepEqual(products, [
    {
      id: '1',
      sku: undefined,
      name: 'Widget',
      description: undefined,
      category: 'widgets',
      brand: undefined,
      price: 9.99,
      rating: NaN,
      stock: NaN,
      active: false,
      tags: ['red', 'small'],
      embedding: [],
    },
  ]);
});
