# Pages Router to App Router translation

## When to load this reference

Load when moving a route, shared component, data-fetching function or API endpoint from `pages/` to `app/`. Use it with the inventory; this table is a decision aid, not a mechanical replacement.

## 1. File and URL mapping

| Pages Router | App Router | Notes |
|---|---|---|
| `pages/index.tsx` | `app/page.tsx` | A page is public only when named `page` |
| `pages/about.tsx` | `app/about/page.tsx` | Nested folders define segments |
| `pages/blog/[slug].tsx` | `app/blog/[slug]/page.tsx` | `params` is a Promise in 15+ |
| `pages/docs/[...parts].tsx` | `app/docs/[...parts]/page.tsx` | Catch-all shape is preserved |
| `pages/api/*.ts` | `app/**/route.ts` | Route Handler, not a page |
| `pages/_app.tsx` | `app/layout.tsx` | Root layout plus providers |
| `pages/_document.tsx` | `app/layout.tsx` | Own `<html>` and `<body>` |
| `pages/_error.tsx` | `app/error.tsx`, `global-error.tsx` | More granular boundaries |
| `pages/404.tsx` | `app/not-found.tsx` | `notFound()` triggers the boundary |
| `pages/500.tsx` | `app/error.tsx` / `global-error.tsx` | Server errors need explicit handling |
| `middleware.ts` | `middleware.ts` or `proxy.ts` | Proxy rename is Next.js 16 and Node-only |

Do not keep a `page` and a `route` at the same segment level; they conflict.

## 2. Data-fetching translation

### `getServerSideProps`

A Pages Router page receives `{ req, params }`, reads the session and returns props. In the App Router the page is an async Server Component: await `params`, call the same session and tenant-filtered data function, and render the result. Hooks and browser APIs require a Client Component boundary.

Behavioural notes:

- Move auth and tenant filtering into the data-access function so every caller shares the rule.
- `redirect()` and `notFound()` replace `{ redirect }` and `{ notFound }` return values.
- Preserve status codes and cache headers deliberately; a Server Component does not inherit `getServerSideProps` semantics automatically.
- `cookies()`, `headers()` and `draftMode()` are async in 15+ and synchronous access is removed in 16.
- In Next.js 15+, `fetch` is not cached by default. Use `cache: 'no-store'` to make dynamic intent explicit and `force-cache` only when intended.

### `getStaticProps`

| Pages Router | App Router |
|---|---|
| `return { props }` | Fetch in the Server Component or a cached data function |
| `revalidate: 60` | `fetch(url, { next: { revalidate: 60 } })` or `revalidate` segment config |
| `notFound: true` | `notFound()` |
| `redirect` | `redirect()` |
| Preview mode | `draftMode()` and a preview-aware data path |

In 15+, the default fetch cache is off. `getStaticProps` parity therefore needs an explicit cache decision, not just a move. Prefer a shared cached function with tags over repeating fetch options across pages.

### `getStaticPaths`

| Pages Router | App Router |
|---|---|
| `paths: [{ params }]` | `generateStaticParams()` returns the segment object |
| `fallback: false` | `export const dynamicParams = false` |
| `fallback: true` | `dynamicParams = true` plus a loading boundary |
| `fallback: 'blocking'` | `dynamicParams = true`; streaming changes the UX |
| `revalidate` | Cache or segment revalidation |

`generateStaticParams` can live in a layout and applies to nested segments. It does not fetch page data; it only enumerates params. If the path list is large, measure build time and consider on-demand rendering.

## 3. Routing and navigation

| Pages Router | App Router | Behavioural difference |
|---|---|---|
| `useRouter()` from `next/router` | `useRouter()` from `next/navigation` | No `pathname`, `query`, `asPath`, `isReady` or `route` |
| `router.pathname` | `usePathname()` | Client Component only |
| `router.query` | `useSearchParams()` plus `useParams()` | Dynamic params and search params are separate |
| `router.events` | `usePathname`/`useSearchParams` effects | No equivalent event emitter |
| `router.push` / `replace` | Same names on the new router | They queue a transition and do not return a Promise |
| `router.prefetch` | `Link` prefetch or `router.prefetch` | Cross-router navigation is a hard navigation |
| `next/compat/router` | No equivalent | Use the compat hook in components shared by both routers |

For shared components, `useRouter` from `next/compat/router` returns the Pages Router instance under `pages/` and `null` under `app/`. Branch on `null`, not on a guessed pathname. Once a component is App-only, switch to `next/navigation` and remove the compatibility branch.

`useSearchParams()` causes a client-rendered boundary during prerendering. Wrap the consumer in `Suspense` with a meaningful fallback instead of forcing the whole page dynamic.

## 4. Shell, metadata and assets

| Pages Router | App Router |
|---|---|
| `_app` providers | Root layout plus a `'use client'` provider component |
| `_app` global CSS | Import global CSS in the root layout |
| `_document` `<html lang>` / `<body>` | Root layout returns `<html>` and `<body>` |
| `next/head` | `metadata` export or `generateMetadata()` |
| `next/head` for viewport | `viewport` export |
| `next/script` | `next/script` in the layout or page |
| `next/font` | `next/font` in the layout |
| `next/image` | `next/image`; legacy component is deprecated |
| `getLayout` page property | Nested `layout.tsx` files |

Metadata notes:

- Use static `metadata` for fixed fields and `generateMetadata()` when params or fetches are involved.
- Child metadata overrides parent fields; do not duplicate a title unless the merge is intended.
- Check canonical, robots, JSON-LD and verification tags in rendered HTML.
- Reading `searchParams` in metadata makes the page request-dependent; confirm intent.

Provider notes:

- Context providers need a `'use client'` component rendered from the root layout.
- Keep provider order identical to the Pages Router shell; a changed order can hide or create bugs.
- Do not import the same global stylesheet from both `_app` and the root layout.

## 5. API routes and mutations

| Pages Router | App Router |
|---|---|
| `req.query` | `await ctx.params` plus `request.nextUrl.searchParams` |
| `req.body` | `await request.json()`, `formData()` or `text()` |
| `res.status().json()` | `Response.json(body, { status })` |
| `res.setHeader()` | `new Response` with `headers` |
| `res.redirect()` | `Response.redirect()` or `redirect()` in a Server Function |
| `export const config` | Route segment config exports |

Preserve the response envelope, status codes, content type, cookies and cache headers. Route Handler `GET` is not cached by default in 15+; validate authorization in the handler. Keep a Route Handler when an external client, webhook or non-form caller needs an HTTP contract, and test that contract directly; a form-only mutation may move to a Server Function.

## 6. Middleware and proxy

- `middleware.ts` still works but is deprecated in 16; `proxy.ts` is the new name.
- `proxy` runs on Node.js only and cannot be configured to edge. Keep `middleware` if edge is required.
- Rename the export, config flags and `skipMiddlewareUrlNormalize` key together.
- Preserve matcher scope; a shorter matcher can expose protected paths or drop headers.
- Keep bridging redirects and rewrites in one place so they do not drift.

## 7. Coexistence rules

1. One router owns each URL; never serve the same path from both.
2. Isolate router-specific hooks behind an adapter shared by both shells.
3. Load global CSS, fonts and analytics once, from the owner shell.
4. Auth, redirects, headers and cookies have one authority.
5. `next/link` prefetch does not cross routers; accept hard navigation or add a deliberate bridge.
6. Record the deletion date and owner for every shim, and run both routers' tests until the last route moves.

## 8. Route-move acceptance checklist

- [ ] Public URL, trailing slash, status and redirect chain match the baseline.
- [ ] Rendering mode and cache headers match the intended decision.
- [ ] Title, description, canonical, robots and OG tags are correct.
- [ ] Server-side authorization is enforced for the new route.
- [ ] Loading, error, empty and not-found states exist where the old route had them.
- [ ] A browser journey and a lower-level test cover the move.
- [ ] The old route is removed or redirected, links are updated, and ownership is recorded.

## Sources

- Next.js, *Migrating from `pages` to `app`* (page last updated 2026-10-20; checked 2026-12-07): https://nextjs.org/docs/app/guides/migrating/app-router-migration
- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *How to upgrade to version 15* (page last updated 2026-10-15; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-15
- Next.js, *Route Handlers* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js, *Mutating Data* (page last updated 2026-10-14; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/mutating-data
