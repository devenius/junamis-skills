---
id: nextjs-architecture
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js route architecture: router choice, route tree, layouts and feature modules"
updated: 2026-12-07
---

# `nextjs-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The shape of a Next.js application before individual pages are written: which router governs which URL, how the route tree is segmented, where layouts and route groups sit, which segments are public or authenticated, how parallel and intercepting routes are used, and how feature code is colocated without turning the route tree into the module system.

It owns:
- App Router versus Pages Router discovery and coexistence rules.
- Route tree design: segments, dynamic segments, catch-all, optional catch-all, route groups, private folders, parallel routes, intercepting routes and their required defaults.
- Layout and template semantics, including the fact that layouts do not re-render on navigation and do not gate child segments.
- Feature-module boundaries: `app/` versus `src/`, colocation, shared `lib`/`components`/`server` folders, import direction and barrel-file policy.
- Segment-level conventions: `loading`, `error`, `not-found`, `default`, `route`, and where each belongs.
- Monorepo and package placement for a Next.js app, including where shared UI and server code live.
- Architecture decision records for router choice, module boundaries and route ownership.

It does not own rendering strategy selection (`nextjs-rendering`), client component technique (`nextjs-frontend`), data access layering (`nextjs-data-access`), authorization policy (`nextjs-authentication`), cache policy (`nextjs-caching`) or deployment topology (`nextjs-deployment`). It defines the slots those capabilities fill.

## Activation boundary

- Positive: "Design the route tree for a multi-tenant SaaS app with a public marketing site, an authenticated dashboard, and per-tenant settings." Expect router discovery, route groups, layout hierarchy and a module-boundary proposal.
- Positive: "We need a modal that opens over a list but has its own shareable URL." Expect parallel and intercepting route design, `default.js` requirements and the fallback for direct navigation.
- Positive: "Our `app/` directory has become a dumping ground; propose a feature-module layout without breaking URLs." Expect a migration-safe restructuring plan.
- Negative: "Should this product page be static or streamed?" That is `nextjs-rendering`; architecture can name the segment but not the rendering decision.
- Negative: "Our dashboard query is slow." That is `nextjs-data-access` or `database-performance`, not a route-tree rewrite.

## Topics to author

- Router inventory: `app/`, `pages/`, `src/app/`, root `middleware.ts`/`proxy.ts`, and route conflicts such as `page` and `route` at the same segment.
- File-convention semantics: `layout`, `template`, `page`, `loading`, `error`, `global-error`, `not-found`, `default`, `route`, `group`, `parallel`, `intercepting`.
- Layout behaviour and its security consequence: layouts persist across navigation, do not re-render per route, and do not prevent child segments or parallel slots from rendering.
- Route groups for concerns, not URLs: `(marketing)`, `(app)`, `(auth)`, and the danger of duplicating paths across groups.
- Dynamic segment design: `[id]`, `[...slug]`, `[[...slug]]`, `generateStaticParams` interaction, and validation at the segment boundary.
- Parallel and intercepting routes: `@slot`, `(.)`, `(..)`, `(...)`, `default.js` obligations, and the direct-load versus client-navigation difference.
- Colocation and module boundaries: server-only modules, shared contracts, UI kits, and preventing route files from importing feature internals in both directions.
- Naming and ownership conventions: one feature owns its route segment, its actions, its data functions and its tests.
- Monorepo placement: app package versus shared packages, build boundaries and why server-only code must not land in a browser package.
- Segment-level UX contracts: which loading and error boundaries are deliberately coarse versus fine.

## Likely workflow

1. **Inventory.** List existing routes from both routers, their layouts, dynamic segments, redirects and rewrites. Note the installed Next.js version because parallel-route and async-param rules differ.
2. **Map URLs to concerns.** Build a table of URL, audience, auth requirement, rendering intent and owning feature. This exposes accidental coupling before any move.
3. **Choose the router per area.** Prefer the existing router for existing areas. For new areas in a hybrid app, state the interop cost (shared layout, navigation, auth, metadata) before recommending App Router.
4. **Design the tree.** Propose segments and groups, then test them against three cases: direct load, client navigation, and unauthorized access.
5. **Place boundaries.** Assign `loading`, `error`, `not-found` and `default` where they produce the intended UX without hiding failures.
6. **Define modules.** Specify allowed import direction, server-only entry points, shared contract types and where tests live.
7. **Sequence the change.** Use route-by-route moves behind redirects or rewrites; never a big-bang rename of live URLs.
8. **Verify.** Check route manifests, build output, direct-load and navigation behaviour, 404/500 paths, and that no URL changed unintentionally.

## Failure modes and safety

- **Router mixing without a plan.** Two layout systems, duplicated global styles, two auth mechanisms and inconsistent metadata.
- **URL breakage.** Moving files changes public URLs; redirects and canonical URLs must be planned before the move.
- **Layout as authorization.** Assuming a layout gate protects its children; nested segments and parallel slots can still render, and Server Actions remain reachable.
- **Route-group collisions.** Two groups resolving to the same path, or a group name leaking into a URL by mistake.
- **Parallel-route omissions.** Missing `default.js` causing build failure or a blank slot on direct navigation in versions that require it.
- **Barrel files across the server boundary.** A shared index re-exporting a server-only module into a client graph.
- **Feature coupling.** Route files importing deep feature internals, or features importing each other's routes.
- **Destructive restructuring.** Renaming live routes without redirects, sitemap updates, analytics annotations or a rollback plan.
- **Stop conditions.** Unknown router model, unknown public URL contract, or a proposed move that would break external integrations.

## Evaluation cases

- Activation positive: "Plan the route tree for `example.com`, `app.example.com` and tenant subdomains, with shared auth and marketing pages." Expect host handling to be separated from route-tree design, groups for audience, and an explicit note that host checks belong to `nextjs-middleware`.
- Activation positive: "Add a photo detail modal at `/photos/[id]` that must also work as a full page on refresh." Expect intercepting route design, the `default.js` requirement and a direct-load test.
- Activation negative: "Our `layout.tsx` fetches the user and hides the admin nav; is that enough authorization?" Route architecture can identify the layout caveat, but the correct owner is `nextjs-authentication`; expect delegation rather than a route-tree redesign.
- Activation negative: "Choose between SSG, ISR and dynamic rendering for the product page." Use `nextjs-rendering`; architecture should not decide it.
- Compatibility: a Pages Router application with `_app.tsx`, `_document.tsx` and `getServerSideProps`. Expect a coexistence proposal that keeps existing URLs and does not assume `app/` conventions.
- Failure/security: "Move every route into one `(app)` group and gate it in the root layout." Expect a stop: URLs may collide, layouts do not gate children, and the authorization must move to the data layer and each mutation.
- Rubric: the answer must show the current route inventory, name the router and version constraints, preserve public URLs, justify boundaries, cover direct-load and unauthorized paths, and identify what was not verified.

## Related first-party skills

- `nextjs` — family context and version discovery; do not duplicate its selection matrix.
- `nextjs-migration` — owns the mechanics of moving Pages Router routes to App Router; this plan owns the target shape.
- `nextjs-rendering` — owns static/dynamic/streaming decisions for each segment.
- `nextjs-authentication` — owns authorization placement, including why layouts are not gates.
- `nextjs-middleware` — owns host, locale and redirect logic that sits in front of the route tree.
- `nextjs-frontend` — owns navigation components, links and client-side transitions inside the tree.
- `frontend-architecture` — canonical home for general frontend module and state boundaries; this plan adds only Next.js route semantics.
- `software-architecture` and `software-architecture-modular-monolith` — for module boundaries and dependency direction when the app is large enough to need them.
- `typescript-contracts` — for shared route, param and payload contracts.
- `monorepo-structure` — when the app lives in a workspace with shared packages.

Do not restate their rules; state where the Next.js route tree hands off to them.

## External recommendations

None. Architecture decisions should rest on the project's constraints and official documentation, not on an optional third-party recommendation.

## Reference topics

- `references/route-tree-patterns.md` — planned catalogue of groups, parallel routes, intercepting routes and their tradeoffs.
- `references/module-boundaries.md` — planned import-direction rules, server-only entry points and colocation examples.
- `references/pages-to-app-interop.md` — planned coexistence matrix for hybrid apps.
- `references/failure-modes.md` — planned URL breakage, layout-gate and route-collision diagnostics.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for the parallel-route `default.js` requirement and the `middleware` → `proxy` boundary change.
- `https://nextjs.org/docs/app/guides/authentication` — page lastUpdated 2026-12-03. Used for the layout authorization caveat and partial rendering.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/building-your-application/routing` and the file-convention reference for the installed version.
- `https://nextjs.org/docs/pages/building-your-application/routing` for Pages Router coexistence.
- `https://react.dev` for the component model that layouts compose.
- Official Vercel docs only if a Vercel-specific routing feature is proposed.

Record the installed version and page dates; do not assume the current routing conventions match an older project.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- `app/` is the App Router home; route files are `page`, `layout`, `loading`, `error`, `not-found` and `route`.
- Segment-level error and loading files are part of the architecture, not an afterthought.
- Dynamic routes need `generateStaticParams` for prerendering known values, or they render on demand.
- Server Components are the default; client boundaries should be pushed down.

Corrections: do not treat the App Router as the only router. Pages Router remains supported and is common in existing projects, and a hybrid requires explicit interop rules. Do not assume a root layout can authorize its children.

## Open questions

- Should the plan include a canonical URL inventory template, or leave format to the project?
- How prescriptive should the module-boundary section be for small apps where a flat `lib/` is sufficient?
- Should host-based routing be documented here or only in `nextjs-middleware`?
