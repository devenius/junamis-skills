# Catalog search

A small product catalog service. Products live in Redis; the HTTP layer in
`src/server.js` serves listing and update requests.

## Run it

```bash
docker compose up -d redis
pnpm install --frozen-lockfile --ignore-scripts
pnpm seed
pnpm dev
```

`.env.example` documents optional overrides; the code reads environment variables directly, so copy it only if you want to change a default.

The API listens on `http://127.0.0.1:8080`:

- `GET /products?category=widgets&page=1&pageSize=10`
- `PATCH /products/p-001` with a JSON body such as `{"price": 24.5}`
- `GET /healthz`

`pnpm seed` loads the synthetic catalog in `data/products.json` into the
disposable Redis instance and clears it first. It refuses to run when it finds
keys outside the catalog namespace. Never point it at Redis that holds data you
care about. The Redis Query Engine only serves indexes from database 0, so the
fixture uses database 0 rather than a numbered database.

## Test

```bash
pnpm test
```

Tests use the Node test runner and do not need a live Redis for the current
catalog test.

## Layout

```
data/products.json   synthetic catalog
scripts/seed.js      loads the catalog into Redis
src/catalog.js       product reads and writes
src/cache.js         in-process cache used by the service
src/service.js       listing/update use cases
src/server.js        HTTP adapter
test/                tests
```
