# Connections and engines

Checked 2026-12-09 against DbGate 7.3.7 documentation and README. The edition matrix drifts; confirm at https://www.dbgate.io/compare/ before promising an engine.

## Engine matrix

Community engines listed by the documentation: MySQL, MariaDB, PostgreSQL, SQL Server, Oracle, SQLite, MongoDB, Apache Cassandra, ClickHouse, Redis, CockroachDB, DuckDB and Firebird.

Premium-only engines (documentation prose and README): libSQL/Turso, Azure Cosmos DB, Amazon Redshift, Firestore and Amazon DynamoDB; the README also marks Cloudflare D1 and legacy MongoDB 4 as Premium. The marketing comparison page additionally lists IndexedDB and Files (CSV, XML, JSON, JSONL, ZIP, Excel) in the web/cloud columns. Treat the exact per-engine split as version-specific: the docs table renders checkmarks that do not survive text extraction, so read the rendered page.

Engine plugin identifiers in connection configuration include `mssql@dbgate-plugin-mssql`, `mysql@dbgate-plugin-mysql` (also MariaDB), `postgres@dbgate-plugin-postgres` (also CockroachDB and Redshift), `sqlite@dbgate-plugin-sqlite`, `mongo@dbgate-plugin-mongo` and `redis@dbgate-plugin-redis`. Others are installed as plugins.

## Connection fields

Common fields on the connection screen:

- **Server**, **Port** (empty means the engine default), **User**, **Password**.
- **Password mode**:
  - Save and encrypt — stored encrypted, not readable later.
  - Save RAW — stored as-is and readable later.
  - Don't save, ask for password.
  - Don't save, ask for login and password.
- **Is read only** — restricts the connection session.
- **Default database**.
- **Use only database `<default database>`** — hides other databases on the server.
- **Display name**.

Environment-variable equivalents (web/Docker): `SERVER_<id>`, `PORT_<id>`, `USER_<id>`, `PASSWORD_<id>`, `PASSWORD_MODE_<id>` (`askPassword` or `askUser`), `DATABASE_<id>`, `ENGINE_<id>` (mandatory), `READONLY_<id>`, `FILE_<id>`, `URL_<id>`, `SOCKET_PATH_<id>`, `AUTH_TYPE_<id>`.

## TLS

Enable **Use SSL** and verify the server when possible:

- `USE_SSL_<id>=1`.
- `SSL_CA_FILE_<id>` — CA certificate path.
- `SSL_CERT_FILE_<id>`, `SSL_KEY_FILE_<id>` and their password variables for mutual TLS.
- `SSL_REJECT_UNAUTHORIZED_<id>=1` — reject unauthorized certificates. Prefer this in production.
- `SSL_TRUST_CERTIFICATE_<id>` / trustServerCertificate (MSSQL) — bypasses chain verification. Use only for a known self-signed server and document why.

If the database is only reachable internally, prefer an SSH tunnel over exposing the database port.

## SSH tunnel

- `USE_SSH_<id>=1`, `SSH_HOST_<id>`, `SSH_PORT_<id>`, `SSH_LOGIN_<id>`.
- `SSH_MODE_<id>`: `userPassword`, `agent` or `keyFile`.
- `SSH_PASSWORD_<id>`, `SSH_KEY_FILE_<id>`, `SSH_KEY_FILE_PASSWORD_<id>`.

Prefer an agent or a passphrase-protected key over a password. The SSH host should be a jump host you control, not the database server itself.

## Read-only mode

"Is read only" / `READONLY_<id>` makes that connection read-only within DbGate. It is a session restriction:

- For engines that support read-only sessions it blocks writes in the session.
- For engines without read-only session support, SQL queries cannot be executed at all in this mode (documented behaviour).
- It is not a database grant. Always pair it with a read-only database user, because another connection, a shell, or another client can still write with the same credentials.

## Credential handling

- Encrypted storage protects against casual file reading, not against a compromised host or a stolen key.
- RAW storage is plaintext on disk; treat the settings volume as a secret.
- Prompting each time is the safest shared-instance default, at the cost of usability.
- Rotate any credential that was stored RAW or may have been exposed.
