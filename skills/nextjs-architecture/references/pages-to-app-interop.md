# Pages to App Router interop

## When to load this reference

Load when an application has both `app/` and `pages/`, when new routes must be added beside existing Pages Router pages, or when a hybrid shows two layout systems, two auth mechanisms or inconsistent metadata. It defines the coexistence contract and hands the mechanics of moving routes to `nextjs-migration`.

## Coexistence model

Two routers can serve one domain, but they do not share a layout, data or navigation model. Treat the hybrid as a deliberate architecture with per-URL ownership, not as a temporary accident.

| Rule | Consequence |
|---|---|
| One owner per URL | A path served by both routers is a defect even if one wins by precedence. |
| One layout system per area | A Pages Router area keeps `_app`; an App Router area uses a root layout. Do not nest them. |
| One auth and redirect strategy | Proxy/middleware and server checks apply to both, or the private areas differ in security. |
| One metadata strategy | App Router uses the Metadata API; Pages Router uses `next/head` or its existing convention. |
| One navigation model | `next/link` works in both, but route-change focus, scroll and pending UI differ. |
| One URL contract | Redirects, canonicals, sitemaps and external links must cover both routers. |

Do not rely on router precedence to resolve a duplicate path. Rename, redirect or remove one side.

## Feature matrix

| Concern | Pages Router | App Router | Interop decision |
|---|---|---|---|
| Root shell | `pages/_app.tsx` | `app/layout.tsx` | Keep `_app` for Pages areas; do not mount the App Router root inside it. |
| Document | `pages/_document.tsx` | Root layout renders `<html>` and `<body>` | Only one document owner per area. |
| Data at request time | `getServerSideProps` | Async Server Component or Route Handler | Do not convert in place without checking auth and caching. |
| Data at build time | `getStaticProps`, `getStaticPaths` | `generateStaticParams`, static rendering | Preserve revalidation semantics per route. |
| API | `pages/api/*` | `app/**/route.ts` | One endpoint owner per path; webhooks need explicit auth in both. |
| Metadata | `next/head` or `_document` | `generateMetadata` / `metadata` | Do not emit duplicate titles or canonicals across the boundary. |
| Auth | `_app`, HOC, `getServerSideProps` | Layout, page, data function, proxy | Authorization belongs in the data layer for both. |
| Loading UI | Route-level state or `_app` | `loading.tsx`, Suspense | Different UX models; do not promise identical transitions. |
| Errors | `_error.tsx`, `ErrorBoundary` | `error.tsx`, `global-error.tsx` | Both need a recovery path and logging. |
| 404 | `pages/404.tsx` | `not-found.tsx` | Keep one 404 experience per area. |
| Redirects | `next.config`, `getServerSideProps` | `redirect()`, `next.config`, proxy | Centralize permanent redirects where possible. |
| Images and fonts | `next/image`, `next/font` | Same components | Shared usage is fine; check version-specific defaults. |
| Middleware | `middleware.ts` or `proxy.ts` | Same root file | One interception layer applies to both routers. |

## Shared layout and providers

- **Do not render the App Router root layout from `_app`.** They are separate trees; combining them duplicates `<html>`, styles and providers.
- **Duplicate providers deliberately or extract them.** A theme, query client or analytics provider needed by both areas should live in a framework-neutral module imported by both shells.
- **Global CSS has one entry per area.** Importing the same global stylesheet twice can duplicate resets and cascade order.
- **Keep navigation consistent.** A user moving from an App Router page to a Pages Router page should not lose the header, locale or session context.
- **Test cross-router navigation.** `next/link` between routers works, but loading, scroll and focus behavior may differ.

## Authorization and redirects

A hybrid often grows two auth paths: one in `_app` or `getServerSideProps`, another in a layout or proxy. That is a security risk.

1. **Pick one session resolution.** Read and verify the session in a shared server module used by both routers.
2. **Authorize at the data source.** Both `getServerSideProps` and App Router data functions must check the user and tenant; neither layout nor `_app` is a gate.
3. **Keep redirects coarse in interception.** Proxy/middleware may redirect anonymous users, but it is not the only check.
4. **Use one login and logout path.** Two auth flows produce inconsistent cookies and redirect loops.
5. **Test a forbidden request in both routers.** A page hidden in one router does not protect an API route in the other.

## Metadata and SEO

- A Pages Router page and an App Router page can emit different titles, canonicals and Open Graph tags; audit the whole public surface.
- Do not duplicate a canonical URL across two routers for the same content. Choose one canonical owner and redirect the other.
- Sitemaps must include the final URL, not both variants.
- Locale and host handling should be centralized in proxy/middleware, not reimplemented per router.
- Structured data and social images should follow the same content owner even if the rendering API differs.

## Data fetching interop

| Need | Safe approach |
|---|---|
| Shared read used by both routers | Extract a server-only function returning a DTO; call it from `getServerSideProps` and from the App Router data function. |
| Shared mutation | Put validation and authorization in the shared function; expose a Pages API route and a Server Function/Action as thin adapters. |
| Cache semantics | Do not assume the same defaults; Pages `getStaticProps` revalidation and App Router caching are separate models. |
| Session in both | Resolve once in a shared module; do not read cookies differently per router. |
| Error shape | Normalize errors before they cross the router boundary. |

## Sequencing a coexistence change

1. **Inventory both routers** with URLs, layouts, data functions and auth checks.
2. **Declare ownership** for every URL; resolve duplicates before adding features.
3. **Centralize shared concerns**: session, redirects, metadata policy, design tokens.
4. **Add new routes in the chosen router** for that area; do not mix conventions in one route.
5. **Move existing routes only with redirects**, canonical updates and a rollback path; use `nextjs-migration` for the mechanics.
6. **Verify cross-router navigation**, direct load, unauthorized access and metadata on both sides.

## Verification

- Request every changed URL directly and through navigation.
- Check title, canonical and Open Graph output for both routers.
- Attempt a forbidden read and write in each router.
- Confirm the session cookie and redirect behavior are identical.
- Inspect the client bundle for server-only modules from either router.
- Confirm old URLs redirect once, not in a chain.

## Checklist

- [ ] Every URL has exactly one router owner.
- [ ] Only one document and layout system per area.
- [ ] Shared providers and session resolution are extracted.
- [ ] Authorization is enforced in data functions and mutations on both sides.
- [ ] Metadata and canonicals do not conflict.
- [ ] Redirects cover moved URLs and avoid chains.
- [ ] Cross-router navigation and direct load were tested.
- [ ] The migration mechanics are delegated to `nextjs-migration`.

## Sources

- Next.js documentation, "Pages Router routing", https://nextjs.org/docs/pages/building-your-application/routing — accessed 2026-12-07.
- Next.js documentation, "Custom App", https://nextjs.org/docs/pages/building-your-application/routing/custom-app — accessed 2026-12-07.
- Next.js documentation, "Custom Document", https://nextjs.org/docs/pages/building-your-application/routing/custom-document — accessed 2026-12-07.
- Next.js documentation, "getServerSideProps", https://nextjs.org/docs/pages/building-your-application/data-fetching/get-server-side-props — accessed 2026-12-07.
- Next.js documentation, "getStaticProps", https://nextjs.org/docs/pages/building-your-application/data-fetching/get-static-props — accessed 2026-12-07.
- Next.js documentation, "API routes", https://nextjs.org/docs/pages/building-your-application/routing/api-routes — accessed 2026-12-07.
- Next.js documentation, "App Router migration", https://nextjs.org/docs/app/guides/migrating/app-router-migration — accessed 2026-12-07.
- Next.js documentation, "Project structure", https://nextjs.org/docs/app/getting-started/project-structure — accessed 2026-12-07.
