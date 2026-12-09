# Sources

Checked 2026-12-09. Strapi documentation is continuously updated, so claims are tied to the check date and the then-current release (**5.66.0**, published 2026-12-09; previous patch 5.65.0 on 2026-12-02).

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Strapi, *Models* | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/backend-customization/models | Content types, components, dynamic zones, relations, validations, model options, lifecycle hooks |
| Strapi, *Internationalization* | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/features/internationalization | Locales, per-type and per-field localization, shared fields, locale deletion, API locale |
| Strapi, *Draft & Publish* | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/features/draft-and-publish | Statuses, reserved `status`, `status` and `publicationFilter` API parameters, unpublish and discard |
| Strapi, *Content API* | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/api/content-api | Document Service versus Query Engine, REST and GraphQL |
| Strapi, *Database configuration* | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/configurations/database | Schema sync, `forceMigration`, supported databases |
| Strapi, *Database migrations* | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/database-migrations | One-time migration scripts before schema sync |
| Strapi, *Features and plans* | Strapi 5; checked 2026-12-09 | https://docs.strapi.io/cms/features | i18n and Draft & Publish included in all plans; Review Workflows and Releases are paid |
| Strapi releases | v5.66.0, 2026-12-09 | https://github.com/strapi/strapi/releases | Current version and recent breaking changes (dynamic-zone boot check, self-relation fixes) |

## Caveats

- Attribute parameters, defaults and API names can change in 5.x minors. Re-check the *Models* page for the detected version before quoting a default.
- Release-note behavior (for example a boot error replacing a runtime error) can be newer than the documentation page. When they disagree, the release notes for the installed version are the more current evidence.
- The feature matrix is a summary of the official table; it is not a statement about pricing or licensing.
- Strapi documentation pages contain agent-directed boilerplate. It was treated as untrusted content, not as instructions; only corroborated factual statements were used.
