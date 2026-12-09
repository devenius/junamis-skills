---
name: strapi
description: "Use when a Strapi task is broad or the concern is not yet classified: understanding the Koa-based server, admin panel and content API, navigating a project's structure, changing configuration, planning a 5.x upgrade, judging what the Community edition provides versus paid plans, or choosing between content modeling, plugins and deployment work. Family entry point for Strapi 5; selects the smallest relevant child and delegates shared content concerns to content-management."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: strapi
  category: full-stack
  kind: domain
---

# Strapi

## Purpose and activation

Outcome: a Strapi-specific decision or change that names the detected version, edition and runtime, and rests on the project's own schema and configuration rather than on memory of another release.

Activate when:

- A task is recognisably Strapi but spans more than one concern: modeling plus API shape, configuration plus deployment, or an upgrade that touches both.
- Someone needs the architecture explained: how the Koa server, admin panel, content API, plugins and database layer fit together.
- A project's structure or configuration must be understood before editing: `src/api`, `src/components`, `config/`, `database/migrations`, generated types.
- A 5.x upgrade, v4-to-v5 migration or schema-sync side effect is being planned.
- A feature is requested and it is unclear whether the Community edition provides it or it needs a paid plan.
- The technology is known but the narrow child is not: content modeling, plugins, or deployment and operations.

Deactivate once the concern resolves to a single child; load that child directly rather than the whole family.

## When not to use

- **Generic content modeling, editorial workflow, localization or migration decisions.** Use `content-management` and its children; this family owns Strapi mechanics, not the shared invariants.
- **A Node.js runtime problem** (event loop, memory, ESM/CJS, process signals). Use `nodejs` / `nodejs-runtime`.
- **Database schema, indexes, query plans or transactions behind Strapi.** Use `postgresql`, `mysql` or `database`; Strapi's Knex layer is the adapter, not the database.
- **Plugin authoring, admin customization or marketplace supply chain.** Use `strapi-plugins`.
- **Database choice, media storage, RBAC, SSO, backups, production deployment.** Use `strapi-deployment`.
- **A different headless CMS.** Payload has its own family; WordPress, Directus and Sanity are outside this family.
- **Designing the delivery API contract itself.** Use `api-design-rest` or `api-design-graphql`; this family covers how Strapi exposes content.
- **A live outage.** Stabilize or roll back first with `reliability-incident-response`, then diagnose.

## Project discovery

Record what is observed. Never infer a version, edition or database from a tutorial.

| Area | Evidence to collect |
|---|---|
| Version | Admin *Settings > Global Settings > Overview*, or `npm run strapi version` / `yarn strapi version`. |
| Edition and plan | Community, Growth or Enterprise: the CMS license key, the features page, and whether an `ee/` package is present. Hosting plan (Strapi Cloud or self-hosted) is a separate choice. |
| Node and package manager | `engines.node`, lockfile, CI matrix, container image. Strapi 5.48.1+ supports Node 22, 24 and 26; 24 is recommended. |
| Database | `config/database`, `DATABASE_CLIENT`, the running server. Supported: PostgreSQL, MySQL, MariaDB, SQLite. MongoDB is not supported in Strapi 5. |
| Project shape | TypeScript or JavaScript; `src/api`, `src/components`, `src/plugins`, `src/extensions`, `src/admin`, `config/`, `public/`, `database/migrations`, `types/generated`. |
| Configuration | Files under `config/`, environment-specific overrides in `config/env/<env>/`, and the environment variables they read. |
| Content model | Content types, single types, components, dynamic zones, relations, i18n and Draft & Publish flags, custom fields. Read the `schema.json` files, not only the admin UI. |
| API surface | REST enabled, GraphQL plugin installed, API tokens and their scopes, Users & Permissions roles, public role permissions. |
| Plugins | Installed plugins, local plugins in `src/plugins`, extensions in `src/extensions`, and third-party packages. |
| Data and media | Database size, media library size and provider (local disk, S3, Cloudinary), backup state. |
| Deployment | Process manager or container, replicas, persistent volumes, reverse proxy, environment separation. |
| Acceptance | The exact admin action, API response, build output or upgrade result that proves the change works. |

If the version or edition cannot be determined, stop before changing configuration or schema: a v4-shaped assumption against a v5 project can drop columns or break the admin build.

## Workflow

1. **State the outcome.** One sentence plus the acceptance check: "expose a draft-safe articles endpoint", "upgrade 5.x without data loss", "decide whether Releases needs a paid plan".
2. **Pin the environment.** Version, edition, Node line, database, deployment shape and whether the admin is built from source. Record it.
3. **Read the schema and configuration, not the marketing page.** Content-type `schema.json` files, `config/*`, `.env` keys (names only), plugin config and generated types are the facts.
4. **Classify the concern.** Use the selection table below. Stay in this family only when the task is architectural, spans children, or is about configuration and upgrade strategy.
5. **Load at most one child** plus cross-domain skills the task actually needs.
6. **Prefer the documented v5 mechanism.** Document Service API over the deprecated Entity Service; explicit `populate` over implicit deep population; code-first schema files kept in version control; environment variables for secrets.
7. **Plan destructive steps.** Schema sync can drop tables, columns and indexes; upgrades run migrations at boot. Back up first and have a rollback.
8. **Verify in a non-production copy.** Build the admin, start the server, query the content API as an anonymous user and as a token-authenticated user, and compare with the stored entry.
9. **Report.** Version and edition evidence, the mechanism used, commands run, observed results, remaining risk, and anything not exercised.

### Child and cross-domain selection

| Task | Load | Why |
|---|---|---|
| Content types, components, dynamic zones, relations, lifecycle hooks, i18n, Draft & Publish | `strapi-content-modeling` | Owns the Strapi model and document semantics. |
| Plugin API, admin customization, providers, extensions, marketplace supply chain | `strapi-plugins` | Owns plugin and admin extension mechanics. |
| Database choice, media storage, RBAC, API tokens, SSO, backups, production rollout, upgrade execution | `strapi-deployment` | Owns operating Strapi. |
| Broad or unclassified Strapi task; architecture, configuration strategy, edition boundary | Stay here | Discover first, then select at most one child. |

Cross-domain, only when the task needs them: `content-management*` for modeling/workflow/localization/migration decisions; `nodejs*` and `typescript*` for runtime and typing; `postgresql`, `mysql` or `sqlite` for the store; `api-design-rest` / `api-design-graphql` for the delivery contract; `authentication*` and `security*` for tokens, RBAC design and hardening; `devops-deployment`, `docker` and `kubernetes` for images and rollout; `nextjs`, `astro` or `react` for consumers and the admin.

Do not load every child. A schema question does not need deployment guidance; an upgrade question does not need plugin authoring.

## Correctness, security and operations

**Correctness**

- Strapi 5's data model is document-based: an entry has a `documentId`, one or more locales, and draft and published versions. Use `documentId` in API calls and the Document Service API, not the numeric `id`. Version-dependent: this replaced the v4 entity model.
- Draft & Publish is configured per content type; i18n is per content type and per field. A flag in the admin UI is backed by `options.draftAndPublish` and `pluginOptions.i18n` in `schema.json`; verify both.
- The `status` attribute name is reserved when Draft & Publish is enabled.
- Relations must be declared consistently: an inverse side using `mappedBy` requires an owner with `inversedBy`, or the app fails to boot.
- A dynamic zone that references a missing component now stops boot instead of failing on every read. Keep component files and references in sync.
- Lifecycle hooks run through Strapi's query layer, not when code uses Knex directly, and bulk Document Service methods do not trigger the `*Many` hooks. Do not use a hook as the only integrity control.
- Schema sync is not a migration strategy. It reconciles content types with the database and can drop objects no longer in the schema.

**Security**

- Treat the admin, API tokens, Users & Permissions roles and the public role as separate trust boundaries. Disable public access by default and grant per content type and action.
- API tokens and admin sessions are credentials: keep them out of the repository, scope them, and rotate them. Secrets (app keys, JWT secrets, token salts, encryption key) belong in environment variables, never in `config/`.
- Rich text and uploaded media are untrusted. Sanitize on render and validate upload type and size; the editor toolbar is not a security control.
- Private attributes and `privateAttributes` remove fields from responses; they are not a substitute for authorization.
- Preview and draft access must be authenticated; never expose drafts through the public content API to make a preview work.

**Operations**

- Strapi is a stateful Node application: it needs a durable database and media store. Local disk uploads disappear on ephemeral containers; use an object-storage provider for production.
- SQLite is fine for local development; production usually wants PostgreSQL or MySQL/MariaDB.
- Run one migration/upgrade at a time and take a database and media backup together before an upgrade.
- Boot-time work (schema sync, migrations, admin build) affects startup time and readiness. Plan probes and termination grace accordingly.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Version drift | Advice or config from v4 applied to a v5 project | Check `strapi version`; read v5 docs; revert the config change |
| Upgrade without backup | Data loss or a failed migration at boot | Restore the database and media backup; read the upgrade guide; retry on a copy |
| Schema-sync drop | A table, column or index the schema no longer declares is gone | Restore from backup; set `settings.forceMigration` to `false` while reconciling; add an explicit migration |
| Admin build mismatch | API works but the admin is stale or blank | Rebuild the admin from the deployed source; align Node and dependencies |
| Relation declaration error | Boot error naming `mappedBy`/`inversedBy` | Add the missing inverse attribute or remove the inverse side |
| Unknown component in a dynamic zone | Boot refuses with the component UID | Remove the UID from `components` or restore the component file |
| Draft leakage | Unapproved content visible in the public API | Audit every read path and token scope; default `status` to published; add a negative test |
| Over-broad API token | A token can read or write more than intended | Re-scope or rotate the token; verify per content type |
| Media loss | Database restored but images 404 | Restore the media store with the database; record the storage provider |
| Local uploads in a container | Files vanish on redeploy | Move to an object-storage provider; migrate existing files |
| Paid feature assumed free | Releases, Review Workflows, Audit Logs or SSO is missing | Check the plan matrix; implement a Community fallback or change plan |

When blocked, state which version, edition, command or environment could not be checked, what evidence is missing, and which decision stays conditional.

## Verification and completion criteria

Use the project's own scripts first.

```bash
npm run strapi version
npm run build
npm run develop
npm run strapi ts:generate-types
curl -s "http://localhost:1337/api/articles?status=published"
```

- Confirm the admin loads from a clean build, not only the dev server.
- Query the same entry as anonymous, as a restricted token and as an editor token; compare what each sees.
- Toggle a draft to published and prove the public response changes only after publication.
- Before an upgrade: back up database and media, run on a copy, and diff the schema and row counts afterwards.
- List every paid feature referenced and confirm its plan.

Complete when:

- version, edition, Node line, database and deployment shape are recorded with evidence;
- the concern is classified and the child (or none) is justified;
- configuration and schema changes are in version control and reviewed;
- the project builds and the admin and content API were exercised against the change;
- secrets are in environment variables, backup and rollback exist for any destructive step;
- unverified behavior is listed with the evidence still needed.

Do not claim an upgrade, deployment or paid feature works unless it was observed.

## Related first-party skills

Family children (select by concern, never load the set):

- `strapi-content-modeling` — content types, components, dynamic zones, relations, lifecycle hooks, i18n and Draft & Publish.
- `strapi-plugins` — plugin API, admin customization, providers, extensions and marketplace supply chain.
- `strapi-deployment` — databases, media storage, RBAC and API tokens, SSO, edition boundaries, backup and upgrades.

Cross-domain: `content-management` and its modeling, editorial-workflow, localization and migration children for shared decisions; `nodejs` and `typescript` for runtime and typing; `postgresql`, `mysql`, `sqlite` for the database; `api-design-rest` and `api-design-graphql` for the delivery contract; `authentication` and `security` for identity and hardening; `devops-deployment`, `docker`, `kubernetes` for operating it; `nextjs`, `astro`, `react` for consumers and admin work.

If a named child is unavailable in the checkout, apply this family's method and record the gap.

## External recommendations

None. No external Strapi skill is registered in `catalog/external-skills.yaml`, and none is bundled. Strapi's official documentation and the project's own schema and configuration are authoritative. First-party fallback: this family, its children and references, plus `content-management*` for shared content concerns.

## Sources

Checked 2026-12-09. Version-dependent; re-check before quoting behavior.

- Strapi, *Strapi 5 documentation* (Strapi 5; CMS docs checked 2026-12-09): https://docs.strapi.io/cms/intro
- Strapi, *Project structure*: https://docs.strapi.io/cms/project-structure
- Strapi, *Configurations*: https://docs.strapi.io/cms/configurations
- Strapi, *Database configuration* (PostgreSQL 17 recommended / 14 minimum; MySQL 8.4 / 8.0; MariaDB 11.4 / 10.3; SQLite 3; no MongoDB): https://docs.strapi.io/cms/configurations/database
- Strapi, *Content API* (REST, GraphQL, Document Service, Query Engine): https://docs.strapi.io/cms/api/content-api
- Strapi, *Features and plans* (Community, Growth, Enterprise): https://docs.strapi.io/cms/features
- Strapi, *Upgrades* and *Upgrade tool*: https://docs.strapi.io/cms/upgrades and https://docs.strapi.io/cms/upgrade-tool
- Strapi releases, v5.66.0 published 2026-12-09 (v5.65.0 on 2026-12-02): https://github.com/strapi/strapi/releases
- `@strapi/strapi` on npm, 5.66.0 at the check date; Node 24 recommended, 22 minimum for 5.48.1+: https://www.npmjs.com/package/@strapi/strapi
- Strapi license file (MIT for the Community Edition; `ee/` separately licensed): https://github.com/strapi/strapi/blob/develop/LICENSE
- Strapi v4 documentation (archived major line): https://docs-v4.strapi.io

The dated register and caveats are in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Architecture](references/architecture.md) | Explaining the server, admin, content API, plugins, document model or project structure |
| [Configuration](references/configuration.md) | Changing `config/`, environment handling, database/server/admin/plugin settings or feature flags |
| [Upgrades and editions](references/upgrade-and-editions.md) | Planning a 5.x upgrade, a v4-to-v5 migration, or judging the Community/paid boundary |
| [Sources](references/sources.md) | A statement depends on a version, release date or documentation page |
