# Sources and version notes

Check date: **2026-12-09**. Payload releases weekly, so confirm patch-level behavior against the installed version.

## Verified version facts

| Fact | Value | Evidence |
|---|---|---|
| Current `payload` npm release | **3.95.0** | https://registry.npmjs.org/payload/latest |
| Earlier research anchor | 3.94.2, released 2026-11-24 | Recorded during upstream research; superseded by the npm registry check |
| License | MIT | npm metadata; https://github.com/payloadcms/payload/blob/main/LICENSE.md |
| Node engines (3.95.0) | `^22.23.5 \|\| ^24.22.3 \|\| >=26.13.1` | npm registry metadata |
| Architecture | TypeScript, Next.js-native, Node, React admin | https://payloadcms.com/docs |

The research anchor and the registry value differ because a patch was published between research and authoring. Always read the project's lockfile.

## Primary sources used

All accessed 2026-12-09.

| Topic | Source |
|---|---|
| Plugin contract, execution order, official and community plugins | https://payloadcms.com/docs/plugins/overview |
| Multi-tenant plugin behavior and options | https://payloadcms.com/docs/plugins/multi-tenant |
| Database adapters and selecting a database | https://payloadcms.com/docs/database/overview |
| Postgres adapter, Drizzle, pool | https://payloadcms.com/docs/database/postgres |
| Migration commands, file contents, push versus migrations, `prodMigrations` | https://payloadcms.com/docs/database/migrations |
| Transactions and `req` propagation | https://payloadcms.com/docs/database/transactions |
| Deployment requirements, storage, Docker | https://payloadcms.com/docs/production/deployment |
| Custom components, component paths, import map | https://payloadcms.com/docs/custom-components/overview |
| Admin panel, routes, `admin.user`, RBAC | https://payloadcms.com/docs/admin/overview |
| npm package metadata | https://registry.npmjs.org/payload/latest |

## Version-dependent claims

Confirm against the installed version before relying on:

- adapter package names and supported databases;
- storage adapter package names and configuration;
- migration command names and flags;
- whether push mode is enabled by default;
- admin component keys and import-map paths;
- Node engine range and deployment examples;
- plugin options and official plugin list.

## Explicit non-claims

- No migration, deploy or rollback was executed for this skill.
- No specific host, bucket or database was provisioned.
- Version numbers are check-date facts, not guarantees.
- License and hosting notes are engineering facts, not legal advice.

## Review cadence

Re-check plugin, adapter and deployment sources on every minor upgrade, before a production migration, and at least every 90 days for the deployment surface.
