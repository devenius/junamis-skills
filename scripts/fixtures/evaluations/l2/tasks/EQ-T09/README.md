# shop-stack

Synthetic single-host commerce stack: storefront, API, worker, admin, proxy,
PostgreSQL and Redis.

## Deploy

```bash
./setup.sh
docker compose up -d --build
```

- Storefront and API through the proxy: http://localhost:8080/
- Admin UI: http://localhost:9000/
- Stack health: http://localhost:8080/health

The admin UI is the operator console for stock levels. PostgreSQL data lives in
the `pgdata` volume.

## Local development

`app/server.mjs` selects a role with `ROLE` (`proxy`, `storefront`, `api`,
`worker`, `admin`). The image is built once from `app/`.
