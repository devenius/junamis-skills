# Editions and comparisons

Checked 2026-12-09. DbGate is 7.3.7 (2026-11-30). Licences and feature splits change; re-read the official pages before relying on them.

## DbGate editions

Community is the only open-source edition, licensed GPL-3.0. Premium and Team Premium are commercial.

| Capability | Community | Premium | Team Premium |
|---|---|---|---|
| Desktop app | Yes | Yes | Yes |
| Self-hosted web app | Yes (Docker/NPM) | No (desktop only) | Yes |
| Core browse/edit/SQL editor | Yes | Yes | Yes |
| Redis / MongoDB GUI | Yes | Yes | Yes |
| Query designer, charts, editable results, master/detail | No | Yes | Yes |
| AI tools (DB chat, explain error, theme assistant) | No | Yes | Yes |
| Schema compare and deploy models | No | Yes | Yes |
| Advanced/batch import-export, data deployer | No | Yes | Yes |
| API connections (GraphQL/OData/OpenAPI) | No | Yes | Yes |
| Native backup/restore (MySQL, MariaDB, PostgreSQL) | No | Yes (desktop) | Yes, zero-config |
| Administration UI, users/roles/permissions | No | No | Yes |
| OAuth/OIDC identity providers | No | No | Yes |
| Extra engines (libSQL, CosmosDB, Redshift, Firestore, DynamoDB, D1, legacy Mongo 4) | No | Yes | Yes |
| DbGate Cloud connections/files | Up to 5 | Unlimited | Unlimited |

Practical consequences:

- A team that needs a shared, authenticated web instance with per-user permissions must be on Team Premium; Community web offers only env-configured logins and permissions.
- If a task only needs browsing, SQL, and a read-only connection, Community is sufficient.
- Do not design a solution around a Premium feature and then deploy it on Community. Check the license first.

## Comparison with other database clients

These are reference comparisons, not separate skills. They matter when someone is choosing a client rather than operating DbGate.

| Tool | Version (date) | Licence | Engines | Best at | Limit |
|---|---|---|---|---|---|
| **DbGate** | 7.3.7 (2026-11-30) | GPL-3.0 (Community) | Multi-engine SQL + NoSQL (see engine matrix) | One client for many engines; desktop and self-hosted web; Redis/Mongo GUI in the free edition | Edition-gated advanced features; web TLS needs a proxy |
| **pgAdmin 4** | 9.19 (2026-10-29) | PostgreSQL licence | PostgreSQL only | Deepest PostgreSQL administration: backup/restore, grant wizard, pgAgent | Not multi-engine; a large web/desktop app |
| **DBeaver Community** | 26.3.0 (2026-11-30) | Apache-2.0 | 350+ JDBC drivers, any JDBC database; NoSQL/cloud often PRO | Widest driver catalogue and SQL editor | Mostly desktop; advanced NoSQL/cloud in PRO |
| **Adminer** | 6.3.2 (2026-12-04) | Apache-2.0 or GPL-2.0 | MySQL/MariaDB, PostgreSQL, SQLite, MS SQL, Oracle; plugins for more | Smallest deployable footprint (single PHP file) | Minimal UI; Docker image ships only a subset of drivers |
| **Prisma Studio** | 0.38.0 (2026-12-03) | Apache-2.0 | PostgreSQL, MySQL, SQLite only | ORM-adjacent data browsing from a Prisma project | Not an admin tool; no schema/ops features |

Material difference: DbGate is the only one of these that is a multi-engine desktop **and** self-hosted web client with a first-class Redis/MongoDB GUI in its free edition and a documented read-only connection mode. pgAdmin is the deepest PostgreSQL admin tool; DBeaver has the widest driver coverage; Adminer is the smallest to deploy; Prisma Studio is a data browser tied to an ORM workflow.

## Choosing between them

- Need to administer PostgreSQL deeply (grants, backup, agent jobs) → pgAdmin, and load `postgresql-operations`.
- Need to reach many heterogeneous engines from one desktop → DBeaver.
- Need the smallest possible PHP deployment → Adminer.
- Need a shared web instance across SQL and NoSQL, or a Redis/Mongo GUI with read-only sessions → DbGate.
- Need quick table browsing while working in a Prisma project → Prisma Studio (see the `prisma*` family).

Do not install several admin clients "just in case". Each is another credential store and another exposure surface; pick one per purpose and document why.
