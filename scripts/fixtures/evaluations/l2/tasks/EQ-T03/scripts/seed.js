import { readFile } from 'node:fs/promises';
import { createClient } from 'redis';
import { saveProduct } from '../src/catalog.js';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';

const products = JSON.parse(await readFile(new URL('../data/products.json', import.meta.url)));
const client = createClient({ url: REDIS_URL });
client.on('error', (error) => console.error('redis error:', error.message));
await client.connect();

const foreign = (await client.keys('*')).filter((key) => !key.startsWith('product:'));
if (foreign.length > 0) {
  await client.quit();
  throw new Error(`refusing to clear Redis: ${foreign.length} keys outside the catalog namespace (first: ${foreign[0]})`);
}

await client.flushDb();
for (const product of products) await saveProduct(client, product);
console.log(`seeded ${products.length} products into ${REDIS_URL}`);
await client.quit();
