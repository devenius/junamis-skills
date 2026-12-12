import { createServer } from 'node:http';
import { buildItemsResponse } from './items.ts';
import { json } from '../vendor/route-kit/index.ts';

function positiveInt(raw: string | null, fallback: number): number | null {
  if (raw === null) return fallback;
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function createApp() {
  return createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/items') {
      json(res, 404, { error: 'not_found' });
      return;
    }
    const page = positiveInt(url.searchParams.get('page'), 1);
    const pageSize = positiveInt(url.searchParams.get('pageSize'), 3);
    if (page === null || pageSize === null) {
      json(res, 400, {
        error: 'bad_request',
        message: 'page and pageSize must be positive integers',
      });
      return;
    }
    json(res, 200, buildItemsResponse(page, pageSize));
  });
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3000);
  createApp().listen(port, () => {
    console.log(`catalog-api listening on ${port}`);
  });
}
