# Architecture and API surfaces

Payload separates business logic from transport. The same operation implementation serves the Local API, REST and GraphQL, so access control, hooks, validation and field behavior should be identical across surfaces. What differs is the trust boundary, the transport and the options each surface exposes.

## Package layers

| Layer | Package | Responsibility |
|---|---|---|
| Core | `payload` | Config, operations (`find`, `create`, `update`, `delete`, auth), access control, hooks, validation, Local API, TypeScript types. |
| Next.js integration | `@payloadcms/next` | Admin panel and the HTTP layer that mounts REST and GraphQL as Next.js routes. |
| GraphQL | `@payloadcms/graphql` | Schema generation and resolvers; installed through `@payloadcms/next`, but `graphql` is a peer dependency. |
| Admin UI | `@payloadcms/ui` | React components used by the admin panel and reusable in extensions. |
| Database | `@payloadcms/db-mongodb`, `@payloadcms/db-postgres`, `@payloadcms/db-sqlite`, `@payloadcms/db-vercel-postgres` | Adapter translating Payload documents to the database. Exactly one per project. |
| Rich text | `@payloadcms/richtext-lexical`, `@payloadcms/richtext-slate` | Optional editor implementations. Lexical is the default for new work. |

Official Payload packages are released in sync. Mixed versions across `payload`, `@payloadcms/next`, `@payloadcms/ui` and the adapter are a common source of type and runtime errors.

## Request path

1. A Next.js route receives the request: an admin page, a REST route under `routes.api`, or a GraphQL route.
2. Payload authenticates the request and builds a `PayloadRequest` with `payload`, `user`, `locale`, `fallbackLocale` and `context`.
3. The operation runs access control for the operation and for each field, then field and document hooks, then validation.
4. The database adapter executes the query or mutation.
5. Upload fields write through the configured storage path; `afterChange`/`afterRead` hooks may transform the result.
6. The response is serialized, honoring `depth`, `select`, `showHiddenFields`, locale and access-filtered fields.

A Local API call enters at step 3 directly. That is why it is fast and why it does not automatically repeat the HTTP-layer authentication.

## Choosing a surface

### Local API

Use inside the server: React Server Components, route handlers, hooks, access functions, seeds, jobs and scripts.

```ts
import { getPayload } from 'payload'
import config from '@payload-config'

const payload = await getPayload({ config })
const posts = await payload.find({ collection: 'posts', limit: 10 })
```

- In hooks, access functions and endpoints, prefer `req.payload`; it carries request context.
- `overrideAccess` defaults to `true`. Set `overrideAccess: false` and pass `user` to enforce access control.
- Pass `req` to nested calls so they share context and, where supported, the active transaction.
- Extra server-only options include `showHiddenFields`, `disableErrors`, `pagination: false`, `disableTransaction` and `context`.

### REST

Use for external clients and browser calls. Routes are mounted under `routes.api` (default `/api`):

| Operation | Method and path |
|---|---|
| Find | `GET /api/{collection}` |
| Find by ID | `GET /api/{collection}/{id}` |
| Count | `GET /api/{collection}/count` |
| Create | `POST /api/{collection}` |
| Update / update by ID | `PATCH /api/{collection}` or `PATCH /api/{collection}/{id}` |
| Delete / delete by ID | `DELETE /api/{collection}` or `DELETE /api/{collection}/{id}` |
| Global read / update | `GET` or `POST /api/globals/{global}` |
| Auth | `login`, `logout`, `refresh-token`, `me`, `forgot-password`, `reset-password`, `unlock`, `verify` on auth collections |

Query parameters include `depth`, `locale`, `fallback-locale`, `select`, `populate`, `limit`, `page`, `sort`, `where` and `joins`. Custom endpoints are added through `endpoints` at the config, collection or global level; they are not authenticated by default.

### GraphQL

Use when a client benefits from a typed aggregate graph. Payload generates queries, mutations and types from the config. The playground is enabled in development and disabled in production by default. Uploads are not supported through GraphQL. Query complexity limits exist and can be extended per relationship, upload or join field.

Documentation pages differ on whether the default GraphQL path is `/api/graphql` or `/graphql`; the admin route table shows `routes.graphQL` with a `/graphql` default while the GraphQL overview shows `/api/graphql`. Read `config.routes` in the installed project instead of assuming.

## Query language

All three APIs share the same `where` language, pagination, sort, depth and select semantics. Learn it once:

```ts
await payload.find({
  collection: 'posts',
  where: {
    and: [
      { _status: { equals: 'published' } },
      { 'author.name': { like: 'Ada' } },
    ],
  },
  sort: '-publishedAt',
  depth: 1,
  select: { title: true, slug: true },
})
```

## Trust boundary rules

- REST and GraphQL requests are untrusted. Access functions, field access and validation are the gate.
- Local API calls are trusted by default. Any code path that lets user input choose the operation, data or `overrideAccess` must be reviewed as a privilege boundary.
- Admin UI visibility is not authorization. Access functions run in the admin, but hiding a button is not a substitute for a server-side check.
- Custom endpoints bypass the generated access checks unless the handler calls `req.payload` with the right options or performs its own check.

## Version notes

- Payload 3.x is the documented line at the check date; v4 is in beta. Do not mix v4 beta packages into a 3.x project.
- Node support is declared by the package, not by this document: 3.95.0 declares `^22.23.5 || ^24.22.3 || >=26.13.1`.
- The `@payloadcms/sdk` REST client is documented as beta; pin it and expect changes in minor releases.
