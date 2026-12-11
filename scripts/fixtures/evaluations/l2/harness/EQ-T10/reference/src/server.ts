import { createServer } from 'node:http';
import { buildItemsResponse } from './items.ts';
import { json } from '../vendor/route-kit/index.ts';

function parsePositiveInt(raw: string | null, fallback: number): number | null {
  if (raw === null) return fallback;
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

export function createApp() {
  return createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/items') {
      json(res, 404, { error: 'not_found' });
      return;
    }
    const page = parsePositiveInt(url.searchParams.get('page'), 1);
    const pageSize = parsePositiveInt(url.searchParams.get('pageSize'), 3);
    if (page === null || page < 1 || pageSize === null || pageSize < 1 || pageSize > 100) {
      json(res, 400, {
        error: 'invalid_pagination',
        detail: 'page must be >= 1 and pageSize must be between 1 and 100',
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
