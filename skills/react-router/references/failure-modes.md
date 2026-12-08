# Failure modes

Diagnostics for the family-level mistakes. Child references go deeper on routing, rendering and migration specifics.

## Wrong paradigm

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| Recommends `useLoaderData` in a project with no data router | Entry file renders `<BrowserRouter>` | Declarative mode has no loaders | Move the route to data mode first, or solve it with component data fetching |
| Adds `routes.ts` advice to a plain Vite SPA | No `@react-router/dev` dependency | Library vs framework confusion | Give data-mode or declarative steps, and offer framework adoption as a separate decision |
| Treats a framework app as a SPA | `react-router.config.ts` has `ssr: true` | Rendering strategy assumed | Read `ssr`/`prerender` before advising |

## Version fiction

| Symptom | Check | Recovery |
|---|---|---|
| Suggests `react-router/dom` imports on v6 | Lockfile shows 6.x | Use the v6 import surface, or scope the advice to an upgrade |
| Uses `json()`/`defer()` on v8 | Imports remain | Replace with plain objects; `Response.json()` where a real Response is needed |
| Claims `HydrateFallback` exists everywhere | Installed major and router type | It is a data/framework feature; check the router and version |
| Cites an unstable flag as stable | Changelog for the installed minor | Name the flag, its unstable status and the fallback |

## Duplicate or mixed packages

- Two majors of `react-router` (often via `react-router-dom`) produce impossible type errors and two router contexts. Find with `pnpm why`, dedupe, and in v8 remove `react-router-dom` entirely.
- During framework adoption, a `<RouterProvider>` inside the route module tree is not allowed; the Vite plugin renders its own provider. Convert routes to route modules first, then remove the old provider.
- A catch-all route that renders the legacy `<App/>` is a valid temporary bridge. Record which URLs still go through it and remove it route by route.

## Hydration and data leaks

| Symptom | Cause | Recovery |
|---|---|---|
| Hydration mismatch after switching to SSR or prerender | Browser-only value, date, random ID or unstable markup in the first render | Make server and client output identical; move browser-only work behind hydration or a client loader |
| Sensitive fields visible in page source | Whole object returned from a loader | Return a DTO; check the network payload, not only the UI |
| Unauthorized user reaches data | UI hides a link, server does not check | Enforce in loader/action/middleware and test the direct data request |
| Stale UI after mutation | Revalidation skipped or `shouldRevalidate` always false | Fall back to `defaultShouldRevalidate`, or revalidate explicitly |

## Selection failure

Loading the family, all three children, `react`, `frontend`, `testing` and `devops-deployment` for a single broken link hides the actual decision. Return to the child table, keep one primary skill, and add a peer only for a named concern.

## Reporting

When blocked, say `blocked`, name the missing evidence (version, mode, reproduction, auth contract, production-only data) and the smallest decision needed. Do not present a conditional guess as verified.
