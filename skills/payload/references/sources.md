# Sources

Check date: **2026-12-09**. All Payload documentation was read from the official site on that date. Versions move quickly; re-verify before implementation.

## Version evidence

| Claim | Source | Value at check date | Caveat |
|---|---|---|---|
| Latest `payload` package | npm registry `https://registry.npmjs.org/payload/latest` | 3.95.0 | The research anchor recorded 3.94.2 (released 2026-11-24); the registry is current. The installed lockfile is authoritative for a project. |
| License | npm metadata and repository `LICENSE.md` | MIT | Payload Cloud and some enterprise features are commercial products; the framework code is MIT. |
| Node engines | npm metadata for `payload` 3.95.0 | `^22.23.5 \|\| ^24.22.3 \|\| >=26.13.1` | Declared by the package, not a guarantee for every deployment target. |
| v4 line | Payload releases | 4.0.0 beta | Beta; do not mix with 3.x in one project. |

## Official documentation

| Topic | URL | Used for |
|---|---|---|
| What is Payload | https://payloadcms.com/docs/getting-started/what-is-payload | Framework identity, Next.js-native model, feature surface |
| Concepts | https://payloadcms.com/docs/getting-started/concepts | Collections, globals, fields, hooks, three APIs, package structure |
| Database | https://payloadcms.com/docs/database/overview | Adapter list and selection trade-offs |
| Local API | https://payloadcms.com/docs/local-api/overview | Operations, options, `overrideAccess` default, transactions, `getPayload` |
| REST API | https://payloadcms.com/docs/rest-api/overview | Endpoint table, query parameters, custom endpoints, SDK |
| GraphQL | https://payloadcms.com/docs/graphql/overview | Generated schema, playground, upload limitation, complexity |
| Admin panel | https://payloadcms.com/docs/admin/overview | `(payload)` project structure, route customization, admin user collection |
| Access control | https://payloadcms.com/docs/access-control/overview | Default access, Local API bypass, access operation |
| Collections | https://payloadcms.com/docs/configuration/collections | Collection options |
| Globals | https://payloadcms.com/docs/configuration/globals | Global options and single-document behavior |
| Fields | https://payloadcms.com/docs/fields/overview | Field types, names, validation, field hooks and access |
| Blocks | https://payloadcms.com/docs/fields/blocks | Block schema, `blockType`, references, conditional blocks, nested uniqueness |
| Localization | https://payloadcms.com/docs/configuration/localization | Field-level localization, fallback, retrieval, status localization beta |
| Drafts | https://payloadcms.com/docs/versions/drafts | `_status`, `draft` parameter, access control for drafts, scheduled publish |
| Uploads | https://payloadcms.com/docs/upload/overview | Upload options, image sizes, limits, restricted types, storage |
| Hooks | https://payloadcms.com/docs/hooks/overview | Hook types, blocking semantics, server-only execution, performance |

## Related primary sources

- Payload repository: https://github.com/payloadcms/payload
- Payload releases: https://github.com/payloadcms/payload/releases
- Next.js documentation: https://nextjs.org/docs
- MongoDB documentation: https://www.mongodb.com/docs/
- PostgreSQL documentation: https://www.postgresql.org/docs/
- SQLite documentation: https://www.sqlite.org/docs.html

## Caveats

- Documentation pages occasionally disagree on defaults (for example the default GraphQL path). Read `config.routes` in the installed project.
- Feature flags and beta labels change between minor releases. Anything marked beta here was beta at the check date.
- Version numbers, npm download figures and release dates are point-in-time observations, not durable facts.
