import { createClient } from 'redis';
import { bootstrapIndexes, indexReport, schemaDrift } from '../src/index-bootstrap.js';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';

const client = createClient({ url: REDIS_URL });
client.on('error', (error) => console.error('redis error:', error.message));
await client.connect();

try {
  const indexes = await bootstrapIndexes(client, { log: console.log });
  for (const [alias, physical] of Object.entries(indexes)) console.log(`alias ${alias} -> ${physical}`);
  console.log(JSON.stringify(await indexReport(client), null, 2));
  const drift = await schemaDrift(client);
  console.log(drift.length === 0 ? 'drift: none' : `drift: ${drift.join('; ')}`);
} finally {
  await client.quit();
}
