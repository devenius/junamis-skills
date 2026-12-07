# Next.js route tree patterns

## When to load this reference

Load when choosing the segment structure for a new area, adding route groups, choosing a dynamic segment or catch-all, designing a parallel or intercepting route, or placing `loading`, `error`, `not-found` and `default` boundaries. Bring the inventory.

## Inventory first

Before proposing a tree, list every existing route and answer:

| Question | Why it matters |
|---|---|
| Which router owns the URL? | `app/` and `pages/` use different conventions and data functions. |
| Is the URL public and externally linked? | A move changes the URL; redirects and canonicals come first. |
| What are the audience, auth and render intent? | Groups and boundaries depend on public/private and static/per-request. |
| Which feature owns the route, and does the path collide? | One owner; groups can collide and `page`/`route` cannot share a segment. |

## Segment conventions

| File or folder | Purpose | Required care |
|---|---|---|
| `layout.tsx` | Shared UI that persists across navigation | Does not re-render per route; does not gate children. |
| `template.tsx` | Wrapper that remounts on navigation | Resets state and effects; use only when remount is intended. |
| `page.tsx` | Routable leaf | Cannot coexist with `route.ts` in the same segment. |
| `loading.tsx` | Instant loading UI for the segment | Fallback shape should match final content to avoid shift. |
| `error.tsx` | Error boundary for the segment subtree | Must be a Client Component and offer recovery. |
| `not-found.tsx` | Missing route or resource UI | Distinguish "no such route" from "no such record". |
| `default.js` | Fallback for an unmatched parallel slot | Required for every `@slot` in Next 16; direct load depends on it. |
| `route.ts` | HTTP endpoint at a segment | Not a page; methods, caching and auth are explicit. |
| `(group)` | Organize without adding a URL segment | Two groups must not resolve to the same path. |
| `@slot` | Parallel region rendered by the parent layout | Direct load and client navigation can differ. |
| `(.)`, `(..)`, `(...)` | Intercept a route for an overlay | The full page must still work on refresh. |
| `[param]` | One dynamic value | Validate and authorize at the boundary. |
| `[...slug]` / `[[...slug]]` | Catch-all or optional catch-all | Can shadow specific routes; test parent and child paths. |

## Route groups

Groups are for concerns, not URLs: `(marketing)`, `(app)`, `(auth)`, `(admin)`. They let each area have its own root layout, providers, metadata defaults and error UI without adding a path segment.

Rules:

1. **One audience per group.** Do not mix public marketing and authenticated app routes in one conditional layout.
2. **Groups do not secure.** A group name is not an authorization boundary; data and mutations still check.
3. **No duplicate paths.** Two groups resolving to `/pricing` will not behave as intended.
4. **Group names never appear in URLs.** If one does, the folder is not acting as a group.
5. **Keep the root layout minimal.** It provides `<html>`, `<body>`, fonts and global providers, not area policy.

## Dynamic segments

| Pattern | Matches | Use when | Avoid when |
|---|---|---|---|
| `[id]` | One segment | A stable identifier addresses a resource. | The value is optional or multi-part. |
| `[...slug]` | One or more segments | A documentation or content path has arbitrary depth. | A more specific static route exists at the same level. |
| `[[...slug]]` | Zero or more segments | The same component serves an index and its children. | The parent path has different behavior or metadata. |

Validate the param before querying: parse it, reject malformed values, check the tenant or owner, and return `notFound()` for a missing or unauthorized resource where the product requires non-disclosure. `generateStaticParams` prerenders known values; it does not validate arbitrary requests and does not replace a runtime check.

## Parallel routes

A parallel route renders multiple segments in one layout through named slots:

```text
app/dashboard/
  layout.tsx          # receives children and analytics
  page.tsx
  @analytics/
    page.tsx
    default.js        # required fallback
```

Use parallel routes when regions load, fail or authorize independently. Every slot needs `default.js` in Next 16; a missing file can fail the build or blank the slot on direct load. Slots are not a security boundary: each slot's data path authorizes independently.

## Intercepting routes

Interception shows a route in the context of another page, typically a modal over a list, while keeping a shareable URL.

| Convention | Intercepts | Typical use |
|---|---|---|
| `(.)` | Same level | Modal over a sibling list. |
| `(..)` | One level up | Modal over a parent route. |
| `(..)(..)` | Two levels up | Nested overlay. |
| `(...)` | From the root | Overlay that can be opened from anywhere. |

Design both paths explicitly:

- **Client navigation** opens the overlay; **direct load or refresh** renders the full page.
- **Close and back** return to the list without losing filter or scroll state where expected.
- **Authorization** runs in both data paths; the overlay is not a weaker route.

If the modal and full page need different data shapes, fetch the shared minimal data in one server function and let each view compose it, rather than duplicating authorization.

## Layouts and templates

- A layout persists across navigation and does not re-render per child. Keep per-route data and side effects out of it.
- A layout receives `children` and parallel slots; it does not know which child matched and cannot reliably block it.
- A template remounts on navigation: useful for animation or per-route providers, destructive to form state.
- Nested layouts compose; remove duplicate landmarks, headings and providers. Route metadata belongs in the Metadata API.

## Segment boundaries

| Need | Boundary | Note |
|---|---|---|
| A fast shell | `loading.tsx` or Suspense | Coarse files cover the segment; finer Suspense is rendering. |
| A recoverable failure for one region | `error.tsx` | Client Component; log and offer retry or navigation. |
| A missing record | `notFound()` plus `not-found.tsx` | Do not render an empty success page. |
| A missing parallel slot | `default.js` | Required in Next 16. |
| A whole-area failure | Group-level `error.tsx` | Keeps the rest of the app usable. |

Boundaries are UX contracts. A boundary that swallows an error or replaces the entire page with a spinner hides the failure instead of handling it.

## Decision table

| Request | Pattern | Do not |
|---|---|---|
| Public marketing site plus authenticated app | Two route groups with separate layouts | One root layout with conditional navigation and auth. |
| Shareable modal over a list | Intercepting route plus a full page at the same URL | Modal-only state with no URL or refresh path. |
| Two independent dashboard panels | Parallel slots with `default.js` | One page that fetches both and blocks on the slower. |
| Legacy pages plus new app routes | Documented hybrid with per-URL ownership | Moving live URLs without redirects. |

## Worked examples

**Photo detail modal.** Tree: `app/photos/page.tsx` for the list, `app/photos/[id]/page.tsx` for the full page, and `app/photos/(.)[id]/page.tsx` for the modal. Verify list → modal, direct load, refresh, close, back and unauthorized access.

**Multi-tenant SaaS.** Groups `(marketing)`, `(auth)` and `(app)`; tenant resolution by a `[tenant]` segment or by host in `nextjs-middleware`; layouts per group; no auth decision in a layout. Verify deep tenant URLs and cross-tenant denial.

## Checklist

- [ ] Every URL has one router and one owning feature.
- [ ] Public URLs are preserved or redirected.
- [ ] Group paths do not collide; dynamic params are validated.
- [ ] Every `@slot` has `default.js`.
- [ ] Intercepted routes work on direct load and navigation.
- [ ] Loading, error and not-found boundaries match the UX.
- [ ] Layouts do not claim to authorize or block children.

## Sources

- Next.js documentation, "Project structure", https://nextjs.org/docs/app/getting-started/project-structure — accessed 2026-12-07.
- Next.js documentation, "Layouts and pages", https://nextjs.org/docs/app/getting-started/layouts-and-pages — accessed 2026-12-07.
- Next.js documentation, "Route groups", https://nextjs.org/docs/app/api-reference/file-conventions/route-groups — accessed 2026-12-07.
- Next.js documentation, "Parallel routes", https://nextjs.org/docs/app/api-reference/file-conventions/parallel-routes — accessed 2026-12-07.
- Next.js documentation, "Intercepting routes", https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes — accessed 2026-12-07.
- Next.js documentation, "default", https://nextjs.org/docs/app/api-reference/file-conventions/default — accessed 2026-12-07.
- Next.js documentation, "generateStaticParams", https://nextjs.org/docs/app/api-reference/functions/generate-static-params — accessed 2026-12-07.
- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
