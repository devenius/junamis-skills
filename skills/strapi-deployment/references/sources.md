# Strapi deployment sources and version register

## When to load this reference

Load when you need the exact URL, version or claim anchor behind a deployment statement, or when re-checking whether a database, Node or plan boundary has changed.

## Verified anchors

Check date: 2026-12-09.

| Anchor | Value | Source |
|---|---|---|
| Strapi version | 5.66.0 (patch releases move quickly) | npm registry `@strapi/strapi` |
| Node engines | `>=22.0.0 <=26.x.x`; supported LTS 22, 24, 26; 24 recommended | npm metadata; Deployment docs |
| PostgreSQL | Recommended 17.0, minimum 14.0 | Database configuration docs |
| MySQL | Recommended 8.4, minimum 8.0 | Database configuration docs |
| MariaDB | Recommended 11.4, minimum 10.3 | Database configuration docs |
| SQLite | 3 | Database configuration docs |
| Unsupported databases | MongoDB/NoSQL, "cloud-native" such as Aurora or Cloud SQL | Database configuration docs |
| SSO licensing | Enterprise plan, or SSO add-on with Growth | SSO docs |
| Community license | MIT; Enterprise code under `ee/` has a separate license | Strapi repository license |

## Source list

- Strapi documentation, *Deployment*: <https://docs.strapi.io/cms/deployment>. Accessed 2026-12-09.
- Strapi documentation, *Database configuration*: <https://docs.strapi.io/cms/configurations/database>. Accessed 2026-12-09.
- Strapi documentation, *Database migrations*: <https://docs.strapi.io/cms/database-migrations>. Accessed 2026-12-09.
- Strapi documentation, *Role-Based Access Control*: <https://docs.strapi.io/cms/features/rbac>. Accessed 2026-12-09.
- Strapi documentation, *API Tokens*: <https://docs.strapi.io/cms/features/api-tokens>. Accessed 2026-12-09.
- Strapi documentation, *Single Sign-On*: <https://docs.strapi.io/cms/features/sso>. Accessed 2026-12-09.
- Strapi documentation, *SSO configuration guide*: <https://docs.strapi.io/cms/configurations/guides/configure-sso>. Accessed 2026-12-09.
- Strapi documentation, *Admin panel configuration*: <https://docs.strapi.io/cms/configurations/admin-panel>. Accessed 2026-12-09.
- Strapi documentation, *Media Library providers*: <https://docs.strapi.io/cms/configurations/media-library-providers>. Accessed 2026-12-09.
- Strapi documentation, *Upgrade tool*: <https://docs.strapi.io/cms/upgrade-tool>. Accessed 2026-12-09.
- Strapi documentation, *Environment variables configuration*: <https://docs.strapi.io/cms/configurations/environment>. Accessed 2026-12-09.
- Strapi documentation, *Backups in Strapi Cloud*: <https://support.strapi.io/articles/1473070694-backups-in-strapi-cloud>. Accessed 2026-12-09.
- npm registry, `@strapi/strapi` 5.66.0 metadata: <https://www.npmjs.com/package/@strapi/strapi>. Accessed 2026-12-09.

## Version-dependent claims

| Claim | What to verify |
|---|---|
| A database is supported | The engine and version appear in the current Database configuration docs |
| A managed database works | Strapi rejects "cloud-native" wrappers; test the actual endpoint |
| Node version | The installed `@strapi/strapi` engines range |
| A feature is Enterprise | The feature page's plan badge; do not infer from the code |
| Backups exist on Cloud | The current Cloud plan documentation |
| A migration is reversible | Strapi has no down migrations; plan a manual revert |
| Schema sync will drop a table | The content type is absent from the deployed schema |

## Re-verification checklist

- [ ] Version read from the installed package, not memory.
- [ ] Database is supported and was created by Strapi.
- [ ] Media has durable external storage for multi-instance deployments.
- [ ] Secrets are stable across deployments of the environment.
- [ ] A restore was tested, not just a backup taken.
- [ ] Upgrade notes were read for the exact target version.
- [ ] No backup, restore, upgrade or smoke test is reported as passed unless it ran.
