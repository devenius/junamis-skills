import { createClient } from 'redis';
import { bootstrapIndexes, driftReport, indexReport } from '../src/index-bootstrap.js';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';

const client = createClient({ url: REDIS_URL });
client.on('error', (error) => console.error('redis error:', error.message));
await client.connect();

try {
  const { productIndex, vectorIndex } = await bootstrapIndexes(client, { log: console.log });
  console.log(`alias idx:product -> ${productIndex}`);
  console.log(`alias idx:product:vector -> ${vectorIndex}`);
  console.log(JSON.stringify(await indexReport(client), null, 2));
  const drift = await driftReport(client);
  console.log(drift.length === 0 ? 'drift: none' : `drift: ${drift.join('; ')}`);
} finally {
  await client.quit();
}
