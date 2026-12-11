import http from 'node:http';
import { createClient } from 'redis';
import { getProduct } from './catalog.js';
import { changeProduct, searchProducts } from './service.js';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';
const PORT = Number(process.env.PORT ?? 8080);

const client = createClient({ url: REDIS_URL });
client.on('error', (error) => console.error('redis error:', error.message));
await client.connect();

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (req.method === 'GET' && url.pathname === '/healthz') {
      return send(res, 200, { ok: true });
    }
    if (req.method === 'GET' && url.pathname === '/products') {
      const result = await searchProducts(client, {
        category: url.searchParams.get('category') ?? undefined,
        page: Number(url.searchParams.get('page') ?? 1),
        pageSize: Number(url.searchParams.get('pageSize') ?? 10),
      });
      return send(res, 200, result);
    }
    const match = url.pathname.match(/^\/products\/([\w-]+)$/);
    if (match && req.method === 'GET') {
      const product = await getProduct(client, match[1]);
      return product ? send(res, 200, product) : send(res, 404, { error: 'not found' });
    }
    if (match && req.method === 'PATCH') {
      const product = await changeProduct(client, match[1], await readJson(req));
      return product ? send(res, 200, product) : send(res, 404, { error: 'not found' });
    }
    return send(res, 404, { error: 'not found' });
  } catch (error) {
    return send(res, 400, { error: error.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`catalog listening on http://127.0.0.1:${PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await client.quit();
    process.exit(0);
  });
}
