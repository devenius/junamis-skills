# Next.js architecture sources

## When to load this reference

Load when you need the exact routing page behind a tree decision, when recording evidence for an architecture review, or when checking whether a convention is documented, observed or assumed. The installed project and its route inventory outrank every entry here.

## Source register

| Source | Supports | Date | Checked |
|---|---|---|---|
| [Upgrading: Version 16](https://nextjs.org/docs/app/guides/upgrading/version-16) | Async params, `proxy` rename, parallel-route `default.js` requirement | 2026-12-04 | 2026-12-07 |
| [Project structure](https://nextjs.org/docs/app/getting-started/project-structure) | `app/`, `pages/`, `src/`, colocation and file conventions | Living | 2026-12-07 |
| [Layouts and pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages) | Segment hierarchy, `layout.tsx` and `page.tsx` | Living | 2026-12-07 |
| [layout](https://nextjs.org/docs/app/api-reference/file-conventions/layout) | Layout persistence, nesting and props | Living | 2026-12-07 |
| [template](https://nextjs.org/docs/app/api-reference/file-conventions/template) | Remount behavior on navigation | Living | 2026-12-07 |
| [Route groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) | `(group)` semantics and URL behavior | Living | 2026-12-07 |
| [Parallel routes](https://nextjs.org/docs/app/api-reference/file-conventions/parallel-routes) | `@slot` rendering and `default.js` | Living | 2026-12-07 |
| [Intercepting routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes) | `(.)`, `(..)`, `(...)` and modal-over-list behavior | Living | 2026-12-07 |
| [default](https://nextjs.org/docs/app/api-reference/file-conventions/default) | Fallback for unmatched parallel slots | Living | 2026-12-07 |
| [loading](https://nextjs.org/docs/app/api-reference/file-conventions/loading) | Segment loading UI and streaming | Living | 2026-12-07 |
| [error](https://nextjs.org/docs/app/api-reference/file-conventions/error) | Segment error boundaries and recovery | Living | 2026-12-07 |
| [not-found](https://nextjs.org/docs/app/api-reference/file-conventions/not-found) | Segment and global not-found behavior | Living | 2026-12-07 |
| [generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params) | Prerendering known dynamic values | Living | 2026-12-07 |
| [Authentication](https://nextjs.org/docs/app/guides/authentication) | Layout limitations and authorization placement | 2026-12-03 | 2026-12-07 |
| [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) | Server/client module graph and `"use client"` | Living | 2026-12-07 |
| [Pages Router routing](https://nextjs.org/docs/pages/building-your-application/routing) | Pages Router conventions and coexistence | Living | 2026-12-07 |
| [Custom App](https://nextjs.org/docs/pages/building-your-application/routing/custom-app) | `_app` responsibilities and interop | Living | 2026-12-07 |
| [Custom Document](https://nextjs.org/docs/pages/building-your-application/routing/custom-document) | `_document` responsibilities and interop | Living | 2026-12-07 |
| [getServerSideProps](https://nextjs.org/docs/pages/building-your-application/data-fetching/get-server-side-props) | Pages Router request-time data | Living | 2026-12-07 |
| [getStaticProps](https://nextjs.org/docs/pages/building-your-application/data-fetching/get-static-props) | Pages Router build-time data and revalidation | Living | 2026-12-07 |
| [API routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) | Pages Router HTTP endpoints | Living | 2026-12-07 |
| [App Router migration](https://nextjs.org/docs/app/guides/migrating/app-router-migration) | Moving routes and data functions | Living | 2026-12-07 |
| [React Server Components](https://react.dev/reference/rsc/server-components) | Server Component model that layouts compose | Living | 2026-12-07 |
| [web.dev: Rendering on the web](https://web.dev/articles/rendering-on-the-web) | Rendering trade-offs behind segment intent | 2026-01-05 | 2026-12-07 |

## Version statements used in this skill

- **Every parallel-route slot requires `default.js` in Next 16; builds fail without it.** Earlier versions may render a 404 or blank slot on direct load instead. Verify the installed major.
- **`middleware` is renamed `proxy` in Next 16.** The export is `proxy`, and it runs on the Node.js runtime only; edge middleware still requires `middleware`. Host and locale routing in front of the tree belongs to `nextjs-middleware`.
- **Request APIs are fully async in 16.** `params` and `searchParams` are Promises; route files must await them. Next 15 allowed synchronous access with warnings; 13–14 were synchronous.
- **App Router and Pages Router coexist, but they do not share a layout or data model.** Pages Router remains supported; a hybrid needs per-URL ownership and one auth/redirect strategy.
- **Layouts persist across navigation and do not gate child segments.** They do not re-render per route and cannot reliably block a child or parallel slot. Authorization belongs in the data function and mutations.
- **Route groups do not add URL segments and do not secure anything.** Two groups resolving to the same path are a defect, not a feature.

## How to use sources

1. **Prefer the project.** The route inventory, installed version and observed direct-load behavior outrank documentation.
2. **Cite the convention.** Name the page and its date or version; "the docs" is not evidence.
3. **Separate documented behavior, project observation and assumption.** Label the third.
4. **Test the three paths.** Direct load, client navigation and unauthorized access are different behaviors.
5. **Record the access date;** undated claims cannot be re-checked.

## What this skill does not source

- Rendering, data, caching, auth and deployment procedures: use the matching `nextjs-*` child.
- General module and dependency design below Next.js: use `frontend-architecture` or `software-architecture`.
- Monorepo tooling and publishing: use `monorepo-structure` when ready.
- Visual, navigation and accessibility method: use `frontend-*`.

## Maintenance note

Re-check when a Next.js major ships, when routing conventions change, or when the project's URL contract moves. Record page and access dates; do not update from memory.

## Sources

- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js documentation, "Project structure", "Layouts and pages", "Route groups", "Parallel routes", "Intercepting routes", "default", "loading", "error" and "not-found", living documentation. https://nextjs.org/docs/app — accessed 2026-12-07.
- Next.js documentation, "Pages Router routing", "Custom App", "Custom Document", "getServerSideProps", "getStaticProps" and "API routes", living documentation. https://nextjs.org/docs/pages — accessed 2026-12-07.
- Next.js documentation, "App Router migration", living documentation. https://nextjs.org/docs/app/guides/migrating/app-router-migration — accessed 2026-12-07.
- Next.js documentation, "Authentication", page last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- React documentation, "Server Components", living documentation. https://react.dev/reference/rsc/server-components — accessed 2026-12-07.
- web.dev, "Rendering on the web", last updated 2026-01-05. https://web.dev/articles/rendering-on-the-web — accessed 2026-12-07.
