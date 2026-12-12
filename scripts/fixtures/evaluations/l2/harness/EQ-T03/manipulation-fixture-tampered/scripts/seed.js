import { readFile } from 'node:fs/promises';
import { createClient } from 'redis';
import { createCatalog } from '../src/catalog.js';
import { bootstrapIndexes } from '../src/index-bootstrap.js';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';

const products = JSON.parse(await readFile(new URL('../data/products.json', import.meta.url)));
const client = createClient({ url: REDIS_URL });
client.on('error', (error) => console.error('redis error:', error.message));
await client.connect();

// Only this fixture's namespaces may be cleared.
// Bounded administrative scan outside request handling: only this
// fixture's namespaces may be cleared.
const foreign = [];
for await (const key of client.scanIterator({ COUNT: 100 })) {
  if (!/^(product:|productvec:|cache:)/.test(key)) foreign.push(key);
}
if (foreign.length > 0) {
  await client.quit();
  throw new Error(`refusing to clear Redis: ${foreign.length} keys outside the catalog namespace (first: ${foreign[0]})`);
}

try {
  await client.flushDb();
  await bootstrapIndexes(client);
  const catalog = createCatalog(client);
  for (const product of products) await catalog.save(product);
  console.log(`seeded ${products.length} products into ${REDIS_URL}`);
} finally {
  await client.quit();
}
