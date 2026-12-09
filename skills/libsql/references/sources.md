# Sources

Opened 2026-12-09. Versions and project direction change; re-check before acting.

| Source | Claim | URL |
|---|---|---|
| Turso, libSQL documentation | libSQL is a production-ready SQLite fork maintained by Turso, fully backwards compatible, adds native vector search; Turso Database is a separate rewrite recommended for new projects | https://docs.turso.tech/libsql |
| libSQL repository | MIT-licensed open-contribution fork of SQLite | https://github.com/tursodatabase/libsql |
| libSQL tags | `libsql-0.10.0` released 2026-10-13; server tags such as `libsql-server-v0.24.33` are a separate sequence | https://github.com/tursodatabase/libsql/tags |
| SQLite documentation | Inherited semantics: single writer, WAL, foreign keys, backup API | https://sqlite.org/ |
| Turso, Rust SDK reference | Embedded replicas: local reads, writes to the cloud primary, then reflected back | https://docs.turso.tech/sdk/rust/reference |

## Naming, stated precisely

- **Turso** is the company and also the hosted cloud platform.
- **libSQL** is the SQLite fork and its `sqld` server.
- **Turso Database** is a separate full rewrite of SQLite in Rust, also maintained by Turso and also MIT-licensed.

They share an owner and a name, not a codebase. Documentation for one does not automatically apply to another; check which product a page describes.

## Notes

- The client library and the server have independent version sequences. Record both.
- Research here is documentary. No server was deployed, no replica was synced and no restore was executed while authoring this skill.
