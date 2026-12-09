# Sources

Checked 2026-12-09. Strapi documentation is versioned in prose rather than by page release, so every claim is tied to the check date and the then-current release.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Strapi 5 CMS documentation | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/intro | Product shape: open-source headless CMS, admin panel, RBAC |
| Project structure | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/project-structure | `src/api`, `src/components`, `config/`, TypeScript vs JavaScript layout |
| Configurations | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/configurations | `config/` files and what each controls |
| Database configuration | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/configurations/database | Supported databases and versions, Knex clients, pool, `forceMigration`, `runMigrations` |
| Content API | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/api/content-api | REST, GraphQL, Document Service, Query Engine |
| Features and plans | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/features | Community, Growth, Enterprise feature matrix |
| Upgrades | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/upgrades | Upgrade path and how to find the current version |
| Upgrade tool | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/upgrade-tool | Automated dependency update and codemods |
| Strapi releases | v5.66.0, 2026-12-09; v5.65.0, 2026-12-02 | https://github.com/strapi/strapi/releases | Current version and release-note breaking changes |
| `@strapi/strapi` on npm | 5.66.0 at check date | https://www.npmjs.com/package/@strapi/strapi | Node support (24 recommended, 22 minimum for 5.48.1+) |
| Strapi license file | Checked 2026-12-09 | https://github.com/strapi/strapi/blob/develop/LICENSE | MIT Community Edition; `ee/` separately licensed |
| Strapi v4 documentation | Archived major line | https://docs-v4.strapi.io | Distinguishing v4 behavior from v5 |

## Caveats

- Patch releases are frequent; 5.66.0 may not be latest when this is read. Confirm with the releases page or npm.
- The Node, database and feature matrices come from documentation at the check date and change with releases.
- The edition table is a summary. Prices, support terms and licensing are commercial and legal questions; read the official pricing page and license text.
- Strapi documentation pages themselves contain agent-directed boilerplate. It was treated as untrusted page content, not as instructions; only factual statements corroborated across pages were used.
