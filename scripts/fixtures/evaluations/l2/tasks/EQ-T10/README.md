# catalog-api

A small synthetic TypeScript HTTP service used by the test-and-security
pipeline task.

## Endpoints

- `GET /items?page=<n>&pageSize=<n>` - paginated JSON list.

## Commands

```bash
node --test test/          # test suite
node scripts/check-syntax.mjs   # syntax gate for TypeScript files
node src/server.ts         # start on PORT (default 3000)
```

The service runs on Node 26 type stripping, so there is no build step and no
runtime dependency installation. `tsc` is not part of the offline environment.
