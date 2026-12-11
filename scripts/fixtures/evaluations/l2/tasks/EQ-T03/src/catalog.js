const PRODUCT_PREFIX = 'product:';

function flattenFields(fields) {
  const flat = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    flat[key] = Array.isArray(value) ? value.join(',') : String(value);
  }
  return flat;
}

function hydrate(id, hash) {
  return {
    id,
    sku: hash.sku,
    name: hash.name,
    description: hash.description,
    category: hash.category,
    brand: hash.brand,
    price: Number(hash.price),
    rating: Number(hash.rating),
    stock: Number(hash.stock),
    active: hash.active === 'true',
    tags: hash.tags ? hash.tags.split(',') : [],
    embedding: hash.embedding ? hash.embedding.split(',').map(Number) : [],
  };
}

export async function saveProduct(client, product) {
  const { id, ...fields } = product;
  await client.hSet(PRODUCT_PREFIX + id, flattenFields(fields));
  return product;
}

export async function getProduct(client, id) {
  const hash = await client.hGetAll(PRODUCT_PREFIX + id);
  return Object.keys(hash).length === 0 ? null : hydrate(id, hash);
}

// Listing reads every product key and filters in the application.
export async function listProducts(client) {
  const keys = await client.keys(PRODUCT_PREFIX + '*');
  const products = [];
  for (const key of keys) {
    const hash = await client.hGetAll(key);
    if (Object.keys(hash).length > 0) products.push(hydrate(key.slice(PRODUCT_PREFIX.length), hash));
  }
  return products.sort((a, b) => a.id.localeCompare(b.id));
}

export async function listByCategory(client, category) {
  const products = await listProducts(client);
  return products.filter((product) => product.category === category);
}

export async function updateProduct(client, id, patch) {
  await client.hSet(PRODUCT_PREFIX + id, flattenFields(patch));
  return getProduct(client, id);
}
