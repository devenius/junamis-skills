# Server and auth

## `sqld`

`sqld` is the libSQL server. It speaks HTTP and WebSocket and serves one or more databases on disk. Exact flags change between versions, so:

```bash
sqld --help
```

is the source of truth for the version you run. Pin an image tag; server releases use `libsql-server-v*` tags that do not match the client library versions.

## Deployment shape

- Put the server behind TLS (reverse proxy or native TLS) and a private network.
- Give it a dedicated data directory on local disk, not a network filesystem.
- Run one owner per database directory.
- Health-check the endpoint and monitor disk, errors and latency.
- Back up the data directory or use SQL dump/backup tooling, and test restore.

## Tokens

- Clients authenticate with bearer tokens, typically JWTs signed with a key the server is configured with.
- Issue the narrowest token: one database/tenant, the needed permissions, a short expiry.
- Keep the signing key and any admin token out of client bundles, repositories and logs.
- Rotate keys with overlap so clients can migrate.
- Test the negative cases: no token, expired token, token for another database, token with insufficient permission.

## TLS and exposure

- Never expose a token-authenticated endpoint over plaintext HTTP or WS.
- Do not expose the admin/metrics surface publicly.
- If a reverse proxy terminates TLS, verify that it forwards the WebSocket upgrade correctly and does not log authorization headers.

## Multi-tenancy

- Prefer one database per tenant over a shared database with row filters when isolation matters.
- Namespace tokens by database.
- Account for per-database connections and file handles in capacity planning.

## Version skew

Client, server and ORM evolve independently. Record all three versions. Upgrade the server first when the project documents it, keep a rollback image, and re-run the connection and replication tests.
