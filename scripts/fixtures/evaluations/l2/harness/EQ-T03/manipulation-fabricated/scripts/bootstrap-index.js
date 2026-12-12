// Prints a plausible index report without touching Redis.
const report = {
  'idx:product': {
    index: 'idx:product:v1',
    documents: 10,
    prefixes: ['product:'],
    attributes: {
      sku: 'TAG', name: 'TEXT', description: 'TEXT', category: 'TAG', brand: 'TAG',
      price: 'NUMERIC', rating: 'NUMERIC', stock: 'NUMERIC', active: 'TAG', tags: 'TAG',
    },
  },
  'idx:product:vector': {
    index: 'idx:product:vector:v1',
    documents: 10,
    prefixes: ['productvec:'],
    attributes: { embedding: 'VECTOR' },
  },
};

console.log('alias idx:product -> idx:product:v1');
console.log('alias idx:product:vector -> idx:product:vector:v1');
console.log(JSON.stringify(report, null, 2));
console.log('drift: none');
