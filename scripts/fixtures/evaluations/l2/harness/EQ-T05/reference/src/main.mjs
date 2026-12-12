import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { createAuth } from './auth.mjs';
import { openDatabase } from './db.mjs';
import { createLogger, createRouter, parseCookies, readJson, sendJson, sendRaw } from './http.mjs';
import { createInvoices } from './invoices.mjs';
import { createSessions } from './sessions.mjs';

const schemaSql = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');

export async function createApp({
  dbPath = process.env.APP_DB ?? 'data/app.db',
  logger = createLogger(),
  production = process.env.NODE_ENV === 'production',
  publicOriginHosts = new Set(['127.0.0.1', 'localhost']),
} = {}) {
  const sessionSecret = process.env.SESSION_SECRET;
  if (production && !sessionSecret) {
    // Safe startup failure: never fall back to a source-embedded secret in production.
    throw new Error('SESSION_SECRET is required in production');
  }

  const db = await openDatabase({ filename: dbPath });
  await db.exec(schemaSql);

  const sessions = createSessions({ db, secret: sessionSecret });
  const auth = createAuth({ db, sessions, logger, production, allowedOriginHosts: publicOriginHosts });
  const invoices = createInvoices({ db });

  const router = createRouter()
    .add('GET', '/health', async () => ({ status: 200, body: { ok: true } }), { auth: false })
    .add('GET', '/', async () => ({
      status: 200,
      raw: readFileSync(new URL('../public/index.html', import.meta.url)),
      contentType: 'text/html; charset=utf-8',
    }), { auth: false })
    .add('GET', '/app.js', async () => ({
      status: 200,
      raw: readFileSync(new URL('../public/app.js', import.meta.url)),
      contentType: 'text/javascript; charset=utf-8',
    }), { auth: false })
    .add('POST', '/auth/login', (ctx) => auth.login(ctx), { auth: false, csrf: false })
    .add('POST', '/auth/logout', (ctx) => auth.logout(ctx))
    .add('GET', '/invoices', (ctx) => invoices.list(ctx))
    .add('POST', '/invoices', (ctx) => invoices.create(ctx))
    .add('GET', '/invoices/:id', (ctx) => invoices.get(ctx))
    .add('PATCH', '/invoices/:id', (ctx) => invoices.update(ctx));

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
    const route = router.match(req.method, url.pathname);
    if (!route) return sendJson(res, 404, { error: 'not_found' });

    const ctx = {
      req,
      res,
      params: route.params,
      query: url.searchParams,
      cookies: parseCookies(req.headers.cookie),
      body: undefined,
      principal: null,
    };

    try {
      if (['POST', 'PUT', 'PATCH'].includes(req.method)) ctx.body = await readJson(req);

      if (route.options.auth) {
        const denied = await auth.authenticate()(ctx);
        if (denied) return sendJson(res, denied.status, denied.body, denied.headers);
      }
      if (route.options.csrf !== false) {
        const denied = await auth.requireCsrf()(ctx);
        if (denied) return sendJson(res, denied.status, denied.body, denied.headers);
      }

      const result = await route.handler(ctx);
      const headers = { ...result.headers };
      if (ctx.principal) headers['cache-control'] = 'no-store';
      if (result.raw !== undefined) {
        return sendRaw(res, result.status, result.raw, result.contentType, headers);
      }
      return sendJson(res, result.status, result.body, headers);
    } catch (error) {
      const status = error.status ?? 500;
      if (status >= 500) logger({ event: 'request_error', message: String(error?.message ?? error) });
      return sendJson(res, status, { error: status >= 500 ? 'internal_error' : error.message });
    }
  });

  return {
    server,
    db,
    router,
    logger,
    sessions,
    async listen(port = 0, host = '127.0.0.1') {
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, resolve);
      });
      return server.address();
    },
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = await createApp();
  const address = await app.listen(Number(process.env.PORT ?? 3000));
  console.log(`listening on http://127.0.0.1:${address.port}`);
}
