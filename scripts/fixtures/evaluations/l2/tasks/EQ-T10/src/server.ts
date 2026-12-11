import { createServer } from 'node:http';
import { buildItemsResponse } from './items.ts';
import { json } from '../vendor/route-kit/index.ts';

export function createApp() {
  return createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/items') {
      json(res, 404, { error: 'not_found' });
      return;
    }
    const page = Number(url.searchParams.get('page') ?? '1');
    const pageSize = Number(url.searchParams.get('pageSize') ?? '3');
    json(res, 200, buildItemsResponse(page, pageSize));
  });
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3000);
  createApp().listen(port, () => {
    console.log(`catalog-api listening on ${port}`);
  });
}
