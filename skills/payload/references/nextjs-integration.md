# Next.js integration

Payload 3 installs into an existing Next.js App Router project. The admin panel, REST API and GraphQL API are ordinary Next.js routes, which means Next.js routing, rendering, caching and middleware decisions directly affect Payload's behavior.

## Route layout

A typical generated project looks like this:

```
app/
  (payload)/
    admin/
      [[...segments]]/
        page.tsx
        not-found.tsx
    api/
      [...slug]/
        route.ts
      graphql/
        route.ts
      graphql-playground/
        route.ts
    custom.scss
    layout.tsx
  (frontend)/
    ...your own pages...
payload.config.ts
collections/
globals/
```

- `(payload)` is a route group: it groups Payload's layouts and styles without adding a URL segment.
- `(frontend)` or equivalent holds the application's own pages. Both live in the same Next.js app.
- The `admin` directory holds admin pages; `api` and `graphql` hold routes.
- If the project does not use the admin, REST or GraphQL, the corresponding directories can be removed. The overhead is confined to those routes.
- `layout.tsx` in `(payload)` sets the document `lang` and `dir`. Despite the generated "DO NOT MODIFY" banner, it is created once and is safe to edit when relocating routes.

## Config access

`payload.config.ts` is imported through the `@payload-config` alias (configured in `tsconfig.json` and the bundler). Server code should use:

```ts
import { getPayload } from 'payload'
import config from '@payload-config'

const payload = await getPayload({ config })
```

In development, `getPayload` participates in hot module replacement, so config edits are reflected. In production, HMR is disabled without a code change. Inside hooks, access functions and endpoints, prefer `req.payload` over importing the singleton.

## Server components and data access

React Server Components can call the Local API directly. This is the main advantage over a remote headless CMS: no HTTP hop between rendering and data.

- Keep Payload access in a server-only module. Never import it into a client component.
- Pass narrow, serializable DTOs to client components; do not ship the full document or secrets.
- Use `overrideAccess: false` with the request's user when rendering user-specific content; the Local API otherwise bypasses access control.
- Pass `req` when available so hooks and transactions share context.
- Remember that server components are not automatically authorized just because they run on the server.

## Caching

Next.js caching sits above Payload and is a frequent source of stale or cross-user content.

- A route that reads per-user data must not be cached as shared output. Check route segment config (`dynamic`, `revalidate`, `fetchCache`) and any `use cache` boundaries.
- If you cache Payload reads, include identity inputs in the key: user, tenant, locale, draft mode.
- Invalidate on mutation using the project's cache tags or path revalidation; a Payload `afterChange` hook is a natural place to do it.
- The admin and REST routes are dynamic by nature; do not force static rendering on them.
- Draft mode and preview must bypass public caches and stay out of search indexes.

## Middleware and route protection

Next.js middleware (or `proxy` in newer versions) can redirect or rewrite requests, but it is a coarse gate. It must not be the only authorization for Payload data:

- Middleware cannot see the document being read or written.
- Payload access functions run at the operation level and are the correct place for document and field rules.
- Use middleware for locale/host routing, login redirects and headers; use access control for data.

## Custom routes and endpoints

- Root-level custom Next.js routes live in the app directory as normal `route.ts` files.
- Payload custom endpoints are mounted under `routes.api` and are unauthenticated by default; check `req.user` yourself.
- Relocating Payload routes requires matching changes in `routes` and the `(payload)` directory structure.
- The import map (`admin.importMap`) is generated. Do not hand-edit it; configure component paths in the Payload config and regenerate.

## Deployment interaction

- On serverless targets, the database connection and the Local API still run in the function; cold starts and connection limits matter.
- On multi-instance deployments, in-memory caches are not shared; use the database or an external cache deliberately.
- Environment variables must be available at both build time and runtime where Payload reads them; a build that inlines the wrong database URL is a common failure.
- See `nextjs-deployment` and `devops-deployment` for the rollout mechanics; this skill owns only the Payload-specific boundary.

## Verification

- `pnpm build` succeeds with the Payload routes present.
- `/admin` loads, logs in and shows the expected collections.
- A REST request returns the same document shape as the equivalent Local API call.
- A draft is absent from an unauthenticated request and present in authenticated preview.
- A per-user page is not served from a shared cache: request it as two users and compare.
