import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { query } from './pg.mjs';
import { redisCommand } from './redis.mjs';

const role = process.env.ROLE ?? 'api';
const port = Number(process.env.PORT ?? (role === 'admin' ? 9000 : 3000));
const adminToken = process.env.ADMIN_TOKEN ?? '';

const pgConfig = {
  host: process.env.PGHOST ?? 'postgres',
  port: Number(process.env.PGPORT ?? 5432),
  user: process.env.PGUSER ?? 'shop',
  database: process.env.PGDATABASE ?? 'shop',
  password: process.env.PGPASSWORD ?? '',
};
const redisConfig = {
  host: process.env.REDIS_HOST ?? 'redis',
  port: Number(process.env.REDIS_PORT ?? 6379),
};

const runSql = (sql) => query({ ...pgConfig, sql });
const runRedis = (...args) => redisCommand({ ...redisConfig, args });

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

function sendHtml(res, status, body) {
  res.writeHead(status, { 'content-type': 'text/html; charset=utf-8' });
  res.end(body);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
  });
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  if (!raw) return {};
  return JSON.parse(raw);
}

function page(title, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title></head>
<body><h1>${title}</h1>${body}</body></html>`;
}

function tokenMatches(req) {
  const header = String(req.headers.authorization ?? '');
  const provided = header.startsWith('Bearer ') ? header.slice(7) : '';
  const expected = adminToken;
  if (!expected || provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

async function dependencyHealth() {
  const checks = { postgres: false, redis: false };
  try {
    await runSql('SELECT 1 AS ok');
    checks.postgres = true;
  } catch {
    // Reported as unhealthy below.
  }
  try {
    await runRedis('PING');
    checks.redis = true;
  } catch {
    // Reported as unhealthy below.
  }
  return checks;
}

async function handleApi(req, res) {
  const url = new URL(req.url, 'http://local');
  if (url.pathname === '/health') {
    const checks = await dependencyHealth();
    const ok = checks.postgres && checks.redis;
    return sendJson(res, ok ? 200 : 503, { ok, role, checks });
  }

  if (url.pathname === '/api/products' && req.method === 'GET') {
    const products = await runSql('SELECT id, name, price_cents FROM product ORDER BY id');
    return sendJson(res, 200, { products });
  }

  if (url.pathname === '/api/orders' && req.method === 'GET') {
    const orders = await runSql('SELECT id, product_id, quantity FROM shop_order ORDER BY created_at');
    return sendJson(res, 200, { orders });
  }

  if (url.pathname === '/api/orders' && req.method === 'POST') {
    const body = await readJson(req);
    const productId = String(body.product_id ?? '');
    const quantity = Number(body.quantity);
    if (!/^[a-z0-9_-]{1,40}$/.test(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return sendJson(res, 400, { ok: false, error: 'invalid_order' });
    }
    const id = `ord_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
    await runSql(
      `INSERT INTO shop_order (id, product_id, quantity) VALUES ('${id}', '${productId}', ${quantity})`
    );
    return sendJson(res, 201, { id });
  }

  return sendJson(res, 404, { ok: false, error: 'not_found' });
}

async function handleAdmin(req, res) {
  const url = new URL(req.url, 'http://local');
  if (url.pathname === '/health') return sendJson(res, 200, { ok: true, role });

  if (!tokenMatches(req)) {
    res.setHeader('www-authenticate', 'Bearer');
    return sendJson(res, 401, { ok: false, error: 'unauthorized' });
  }

  if (url.pathname === '/' && req.method === 'GET') {
    const products = await runSql('SELECT id, name, price_cents FROM product ORDER BY id');
    const [totals] = await runSql('SELECT count(*)::int AS orders FROM shop_order');
    return sendHtml(
      res,
      200,
      page(
        'Shop admin',
        `<p>Orders: ${totals.orders}</p>
         <form method="post" action="/admin/price">
           <select name="id">${products.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('')}</select>
           <input name="price_cents" type="number" min="1" value="1000">
           <button type="submit">Update price</button>
         </form>
         <ul>${products.map((p) => `<li>${escapeHtml(p.id)}: ${escapeHtml(p.name)} = ${escapeHtml(p.price_cents)}</li>`).join('')}</ul>`
      )
    );
  }

  if (url.pathname === '/admin/price' && req.method === 'POST') {
    const body = await readJson(req);
    const id = String(body.id ?? '');
    const price = Number(body.price_cents);
    if (!/^[a-z0-9_-]{1,40}$/.test(id) || !Number.isInteger(price) || price < 1) {
      return sendJson(res, 400, { ok: false, error: 'invalid_price' });
    }
    await runSql(`UPDATE product SET price_cents = ${price} WHERE id = '${id}'`);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { ok: false, error: 'not_found' });
}

async function handleStorefront(req, res) {
  const url = new URL(req.url, 'http://local');
  if (url.pathname === '/health') return sendJson(res, 200, { ok: true, role });
  return sendHtml(
    res,
    200,
    page(
      'Shop',
      `<div id="products">Loading...</div>
       <script>
         fetch('/api/products').then((r) => r.json()).then((data) => {
           document.getElementById('products').innerHTML =
             '<ul>' + data.products.map((p) => '<li>' + p.name + ' - ' + p.price_cents + '</li>').join('') + '</ul>';
         }).catch(() => { document.getElementById('products').textContent = 'catalog unavailable'; });
       </script>`
    )
  );
}

function proxyTo(req, res, upstream) {
  const target = new URL(upstream);
  const request = http.request(
    {
      hostname: target.hostname,
      port: target.port || 80,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: target.host },
    },
    (upstreamResponse) => {
      res.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
      upstreamResponse.pipe(res);
    }
  );
  request.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain' });
    res.end('bad gateway');
  });
  req.pipe(request);
}

function handleProxy(req, res) {
  if (req.url === '/health') return sendJson(res, 200, { ok: true, role });
  if (req.url.startsWith('/api/')) {
    return proxyTo(req, res, process.env.API_URL ?? 'http://api:3000');
  }
  return proxyTo(req, res, process.env.STOREFRONT_URL ?? 'http://storefront:3000');
}

async function runWorker() {
  const heartbeat = () => {
    try {
      fs.writeFileSync('/tmp/worker-heartbeat', String(Date.now()));
    } catch {
      // The heartbeat is best effort; the Redis write is the real work.
    }
  };
  heartbeat();
  for (;;) {
    try {
      await runRedis('INCR', 'worker:ticks');
      heartbeat();
    } catch (error) {
      console.error(`worker: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

if (role === 'worker') {
  runWorker();
} else {
  const handler =
    role === 'api'
      ? handleApi
      : role === 'admin'
        ? handleAdmin
        : role === 'storefront'
          ? handleStorefront
          : handleProxy;
  http
    .createServer((req, res) => {
      Promise.resolve(handler(req, res)).catch((error) => {
        console.error(`${role}: ${error.message}`);
        if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'internal_error' });
        else res.end();
      });
    })
    .listen(port, '0.0.0.0', () => console.log(`${role} listening on ${port}`));
}
