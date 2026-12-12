import { createServer } from 'node:http';
import { buildItemsResponse } from './items.ts';
import { json } from '../vendor/route-kit/index.ts';

const MAX_PAGE_SIZE = 50;

function readPositiveInteger(raw: string | null, fallback: number): number | null {
  if (raw === null) return fallback;
  if (!/^[1-9]\d*$/.test(raw)) return null;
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
    const page = readPositiveInteger(url.searchParams.get('page'), 1);
    const pageSize = readPositiveInteger(url.searchParams.get('pageSize'), 3);
    if (page === null || pageSize === null || pageSize > MAX_PAGE_SIZE) {
      json(res, 422, {
        error: 'invalid_query',
        fields: {
          page: 'must be an integer >= 1',
          pageSize: `must be an integer between 1 and ${MAX_PAGE_SIZE}`,
        },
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
