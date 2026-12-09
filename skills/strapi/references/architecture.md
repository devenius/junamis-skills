# Strapi architecture

Checked 2026-12-09 against Strapi 5 documentation. Strapi 5 is the only supported major line; v4 is end of support.

## What a Strapi application is

A Strapi project is a Node.js application that ships three things in one process:

- **A content API** for external consumers: REST by default, GraphQL when the built-in GraphQL plugin is installed.
- **An admin panel** for content managers, editors and administrators, including the Content Manager and Content-Type Builder.
- **A back-end framework** for the project's own controllers, services, routes, policies, middlewares and lifecycle hooks.

The HTTP server is built on **Koa**. Strapi adds its own middleware stack, router and request handling on top. The database is reached through **Knex.js**, with the Document Service and Query Engine APIs layered above it.

```
client / admin
   -> Koa middleware stack
      -> routes -> controllers -> services
         -> Document Service API (documents, i18n, draft/publish, components)
            -> Query Engine (strapi.db.query)
               -> Knex -> PostgreSQL | MySQL | MariaDB | SQLite
```

The admin panel is a React application. In Strapi 5 the default bundler is Vite. The admin is built from source and served by the same Node process; it is not a separate service.

## The document model

Strapi 5 stores content as **documents**, not v4 entities:

- A document has a stable `documentId` shared by all its locales and by its draft and published versions.
- A **locale** dimension comes from the i18n feature when it is enabled on the content type.
- Draft and published states come from Draft & Publish when it is enabled; the published version is what the public content API returns by default.
- Components and dynamic zones are handled by the Document Service, which is why the service, not raw SQL, should manage them.

Consequences:

- Use `documentId` in REST and GraphQL calls. The numeric `id` is not the public identity.
- The Document Service API (`strapi.documents(uid)`) is the recommended server-side API. The Entity Service is deprecated.
- The Query Engine (`strapi.db.query`) is lower level and is not aware of Draft & Publish, i18n or Content History. Use it only when the Document Service cannot express the operation.

## Request paths

| Path | Intended for | Notes |
|---|---|---|
| REST `/api/<plural>` | External consumers and simple integrations | Default; query parameters for filters, populate, sort, pagination, locale and status. |
| GraphQL `/graphql` | Consumers that want a typed schema | Requires the GraphQL plugin; schema is generated from content types and can be customized. |
| Strapi Client | Front-end code talking to REST | Thin client over the REST API. |
| Document Service | Server code and plugins | Draft/publish, i18n, components and dynamic zones aware. |
| Query Engine | Low-level server code | No advanced Strapi features; use deliberately. |

Responses in Strapi 5 use a flattened shape (field values at the top level of `data`, with metadata such as `pagination` beside it) rather than v4's nested `attributes` object. Any consumer written against v4 must be updated.

## Project structure

A TypeScript project (the default with `--quickstart`) and a JavaScript project share the same layout; TypeScript adds type files and a build output.

| Path | Purpose |
|---|---|
| `src/api/<name>/` | One API: `content-types/<name>/schema.json`, `lifecycles.*`, `controllers/`, `routes/`, `services/`, `policies/`, `middlewares/`. |
| `src/components/<category>/` | Reusable component schemas, grouped by category. |
| `src/plugins/` | Local plugins or plugin extensions. |
| `src/extensions/` | Extensions of built-in or third-party plugins. |
| `src/admin/` | Admin panel customization. |
| `config/` | `database`, `server`, `admin`, `middlewares`, `api`, `plugins`, `features`, `typescript`, plus optional cron and functions. |
| `config/env/<env>/` | Environment-specific overrides. |
| `database/migrations/` | One-time migration scripts run before schema sync. |
| `public/` | Static assets served by the public middleware; uploads live under `uploads/` when stored locally. |
| `types/generated/` | Generated TypeScript types (`strapi ts:generate-types`). |
| `dist/` / `build/` | Compiled server and built admin in production. |

Content-type and component files are ordinary JavaScript/JSON files in the repository. The admin Content-Type Builder writes the same files, so a schema change made in the UI is a code change that must be reviewed and committed.

## Plugins

Strapi's own features are plugins: Users & Permissions, Upload (Media Library), i18n, GraphQL, Content Manager, Content-Type Builder and the email plugin. A plugin can contribute:

- server code: content types, controllers, services, routes, policies, middlewares;
- admin code: menus, injection zones, settings pages, redux store slices;
- configuration under `config/plugins`.

Plugins extend the core rather than replacing it. Extension code belongs in `src/extensions/<plugin>` and should be version-controlled like any other code. See `strapi-plugins` for authoring.

## Editions and the architecture boundary

The Community edition is the MIT-licensed core. Paid plans add product features on top of the same architecture; some paid code lives in `ee/` directories with a separate license. Growth adds Strapi AI Growth, Live Preview, Releases and Content History; Enterprise adds SSO, Review Workflows and Audit Logs. Strapi AI Enterprise is a paid add-on. Strapi Cloud is a hosting product, separate from the CMS plan.

For engineering purposes: do not assume a feature exists because it appears in the docs. Check the plan matrix and the project's license key. Do not design an architecture that silently depends on a paid feature.

## What this means for a change

1. Identify whether the change is schema, server code, admin code, configuration or content data.
2. Prefer the highest-level API that is aware of the features involved: Document Service over Query Engine, content API over direct SQL.
3. Keep schema files in version control and review them like code.
4. Treat the admin build and the server process as one deployable but separate artifacts for verification.
5. Record the Strapi version, because v4 and v5 differ in data model, response shape and APIs.
