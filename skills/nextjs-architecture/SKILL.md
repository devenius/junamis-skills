---
name: nextjs-architecture
description: "Use when the shape of a Next.js application is the decision: App Router versus Pages Router or a hybrid, route tree and segment design, layouts and route groups, parallel and intercepting routes, public versus authenticated areas, or feature-module and import boundaries. Defines the slots that rendering, data, authentication, caching and deployment fill; does not choose a rendering strategy, write client UI or design authorization policy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js architecture

## Purpose and activation

Own the shape of a Next.js application before individual pages are written: which router governs which URL, how the route tree is segmented, where layouts and route groups sit, which areas are public or authenticated, how parallel and intercepting routes behave, and how feature code is colocated without turning the route tree into the module system.

The outcome is a route inventory, a URL-to-concern map, a proposed tree that preserves existing public URLs, explicit layout and segment boundaries, allowed import directions, and a route-by-route change sequence with redirects and rollback.

Activate when:

- designing a new application or a new area that needs a route hierarchy;
- `app/` and `pages/` disagree, or new work must coexist with the other router;
- the `app/` directory has become a dumping ground and needs feature-module boundaries without breaking URLs;
- a modal must open over a list but also work as a full page on direct load;
- route groups, layouts, dynamic segments or parallel slots are being chosen;
- a public URL contract is being changed and redirects or canonical URLs must be planned.

Resolve to this capability when the question is **where a route lives, which layout wraps it, or how code is allowed to import code**. It does not resolve here when the question is how a segment renders, what data it reads, who may access it or how it is cached.

## When not to use

- Static, dynamic, streaming or hydration choice for a segment: use `nextjs-rendering`.
- Cache keys, lifetimes, tags or invalidation: use `nextjs-caching`.
- Server data functions, DTOs or repository boundaries: use `nextjs-data-access`.
- Session checks, redirects and authorization placement: use `nextjs-authentication`.
- Host, locale and redirect interception in front of the tree: use `nextjs-middleware`.
- Client navigation, links, forms or transitions: use `nextjs-frontend`.
- The mechanics of moving existing Pages Router routes: use `nextjs-migration`; this capability defines the target shape.
- General module, state or dependency-direction design below Next.js: use `frontend-architecture` or `software-architecture`.
- Monorepo tooling and package publishing: use `monorepo-structure` when ready.
- Schema, query or transaction design: use `database`.

A route-tree rewrite is not the answer to a slow query, a hydration warning or a missing authorization check.

## Project discovery

Record evidence before proposing a tree. A wrong router assumption invalidates every file convention that follows.

| Area | Evidence to collect |
|---|---|
| Versions | Installed `next` and React versions from the lockfile; the major decides async params, `proxy` naming and parallel-route `default.js` rules. |
| Routers | `app/`, `pages/`, `src/app/`, `src/pages/`, or both. List URLs owned by each and any apparent overlap. |
| URL contract | Public URLs, redirects, rewrites, canonical hosts, trailing-slash policy, locale prefixes and externally linked deep paths. |
| Route files | `layout`, `template`, `page`, `loading`, `error`, `global-error`, `not-found`, `default`, `route`, `@slot`, `(group)`, `(.)` conventions actually present. |
| Dynamic segments | `[id]`, `[...slug]`, `[[...slug]]`, `generateStaticParams`, and where input is validated. |
| Interception | Root `proxy.ts`/`middleware.ts`, matcher, host and locale handling, and what it rewrites or redirects. |
| Modules | `src/` versus root, `lib`/`components`/`server` folders, aliases, barrel files, server-only modules and import direction. |
| Shared code | Design system, shared types, monorepo packages and which of them may reach the browser. |
| Quality gates | Build, type-check, lint, test and route-level checks; whether direct-load and navigation are tested separately. |
| Acceptance | The observable route behavior: URL, layout, direct load, client navigation, unauthorized access and 404/500 paths. |

If the router model or public URL contract is unknown, stop before proposing a move. A tree that is elegant but breaks external links is a regression.

## Workflow

1. **Inventory.** List routes from both routers with their layouts, dynamic segments, redirects and rewrites. Record the installed major.
2. **Map URLs to concerns.** Build a table: URL, audience, auth requirement, rendering intent, owning feature. This exposes accidental coupling before any move.
3. **Choose the router per area.** Prefer the existing router for existing areas. For a new area in a hybrid app, state the interop cost before recommending App Router.
4. **Design the tree.** Propose segments and groups, then test each against direct load, client navigation and unauthorized access.
5. **Place segment boundaries.** Assign `loading`, `error`, `not-found` and `default` where they produce the intended UX without hiding failures.
6. **Define modules.** Specify allowed import direction, server-only entry points, shared contract types and where tests live.
7. **Sequence the change.** Move route by route behind redirects or rewrites; never big-bang rename live URLs.
8. **Verify.** Check the route manifest, build, direct-load and navigation behavior, 404/500 paths, and that no URL changed unintentionally.

### Router decision

| Situation | Default | Required evidence before choosing |
|---|---|---|
| Greenfield application | App Router | Team familiarity, Server Component fit, deployment target and library compatibility. |
| Existing Pages Router app | Keep Pages Router for existing areas | Cost of a partial move; shared layout, auth, metadata and data-fetching interop. |
| New area beside an existing Pages Router | Prefer the existing router unless the area needs App Router features | A concrete feature that Pages cannot provide, plus a plan for two layout systems. |
| Hybrid already in place | Preserve both, define ownership per URL | A URL inventory, one auth/redirect strategy and no duplicate paths. |
| Static marketing site | App Router or Pages, whichever the project uses | Build output mode and metadata requirements. |

Never present the App Router as the only router. Pages Router remains supported, and a hybrid without documented interop produces duplicated layouts, auth and metadata.

## Route tree rules

| Convention | Use for | Watch for |
|---|---|---|
| `layout.tsx` | Shared chrome that persists across navigation | Layouts do not re-render per route and do not gate child segments or slots. |
| `template.tsx` | A wrapper that must remount on navigation | Extra remounts and state resets; use sparingly. |
| `page.tsx` | A routable leaf | A segment cannot have `page` and `route` at the same path. |
| `(group)` | Organizing by audience or concern without changing the URL | Two groups resolving to the same path; group names leaking into links. |
| `[id]` | One dynamic value | Validate and authorize at the segment boundary. |
| `[...slug]` / `[[...slug]]` | Catch-all or optional catch-all | Greedy matches that swallow more specific routes. |
| `@slot` | Parallel regions rendered in the same layout | Every slot needs `default.js`; direct load differs from client navigation. |
| `(.)`, `(..)`, `(...)` | Intercepting a route for a modal or overlay | The intercepted URL must still work as a full page on refresh. |
| `default.js` | Fallback for an unmatched parallel slot | Missing file can fail the build or blank the slot on direct load. |
| `route.ts` | HTTP endpoint at a segment | Conflicts with `page`; it is not a UI route. |

**Groups organize, they do not secure.** A group named `(app)` is a folder convention, not an authorization boundary. **Layouts compose, they do not gate.** A child page, a nested layout and a parallel slot can render even when the parent layout hides navigation. **Dynamic segments are input.** Validate the param and check tenancy before using it in a query.

### Module boundaries

- **One feature owns its segment, actions, data functions and tests.** Route files should compose feature entry points, not reach into another feature's internals.
- **Import direction is one-way:** route → feature public entry → shared modules. Features do not import each other's routes, and shared modules do not import features.
- **Server-only modules are explicit.** Mark them with `server-only`; never re-export them from a barrel that a Client Component imports.
- **Shared contracts are types, not implementations.** Put route params, DTOs and action payload types in a module safe for both environments.
- **Barrels are optional, not automatic.** A barrel that mixes server and client exports creates a boundary leak that is hard to see.
- **Tests live with the owner.** Route-level behavior tests sit beside the feature; shared test utilities do not become a hidden dependency.

### Segment UX boundaries

| File | Scope | Design question |
|---|---|---|
| `loading.tsx` | Segment and children | Is the fallback shaped like the final content, or does it shift layout? |
| `error.tsx` | Segment subtree | Can the user retry or navigate away, and is the error logged? |
| `global-error.tsx` | Root | Does it render its own document, and is it a last resort? |
| `not-found.tsx` | Segment or root | Is a missing resource distinguishable from a missing route? |
| `default.js` | Parallel slot | What appears on direct load when the slot has no active match? |

Coarse boundaries are acceptable when a whole area shares a failure mode. Fine boundaries are needed when one region can fail or wait independently. Do not add a boundary that hides a failure the user must see.

## Correctness, security and maintainability

- **Preserve public URLs.** Moving a file changes the URL. Plan redirects, canonical URLs, sitemap updates, analytics annotations and internal links before the move.
- **Do not use a layout as authorization.** Hidden navigation is presentation; the data function and every mutation must re-check. Parallel slots can render independently of the layout's intent.
- **Avoid route collisions.** Two groups resolving to the same path, `page` and `route` in one segment, or a catch-all shadowing a specific route are build-time or runtime surprises.
- **Keep one layout system per area.** Mixing `_app` and a root App Router layout duplicates global CSS, providers and auth context.
- **Respect the server boundary in the module graph.** A client entry must not import a server-only module through a shared index.
- **Make the tree accessible.** Route changes move focus, announce the new view and preserve scroll expectations; nested layouts must not duplicate landmarks or headings.
- **Keep the tree shallow enough to reason about.** Deep nesting is a UX and ownership decision, not a virtue.
- **Record decisions.** Router choice, group semantics and module direction deserve a short ADR so the next contributor does not re-litigate them.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Router mixing without a plan | Inventory both routers; define one owner per URL; document shared layout, auth and metadata interop before adding files. |
| URL breakage | Stop the move; build a redirect map from the old URL inventory; update canonical links and sitemaps; verify direct loads. |
| Layout treated as authorization | Move the check to the data function and every mutation; add forbidden-read and forbidden-write tests. |
| Route-group collision | List the resolved path for every group; rename or merge groups until each path has one owner. |
| Missing `default.js` | Add a fallback for every `@slot`; test direct load and client navigation separately. |
| Barrel leak across the server boundary | Split the barrel by environment, mark server modules, and inspect the client bundle. |
| Feature coupling | Define a public entry point per feature; remove deep imports and cross-feature route imports. |
| Destructive restructuring | Prefer additive routes behind redirects; rehearse rollback; never rename live URLs without external-link analysis. |
| Unknown router or URL contract | Report blocked; ask for the route inventory and public URL list before proposing anything. |

The diagnostic catalogue with symptoms and proofs is [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own checks and inspect the route behavior, not only the build:

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm test
pnpm build
pnpm start   # or the project's preview command
```

Add task-specific evidence:

- the resolved route manifest, showing one owner per URL;
- direct load of every changed URL, plus client navigation to it;
- unauthorized access, 404 and error paths rendered by the intended boundary;
- a parallel or intercepted route loaded directly and through navigation;
- a redirect check for every old URL that moved;
- a client-bundle check proving no server-only module crossed.

Complete when:

- the router model, installed major and public URL contract are recorded;
- the route inventory and URL-to-concern map exist;
- groups, layouts, dynamic segments and slots have a stated purpose;
- every moved URL has a redirect and an updated canonical reference;
- module direction and server-only entry points are explicit;
- layouts are not presented as authorization;
- direct load, navigation, unauthorized and not-found paths are verified;
- unresolved assumptions and rollback are reported.

## Related first-party skills

Load on demand; none is mandatory. All `nextjs-*` siblings are ready.

- `nextjs` — family context, version discovery and the selection matrix; do not duplicate it.
- `nextjs-migration` — mechanics of moving Pages Router routes; this capability owns the target shape.
- `nextjs-rendering` — static/dynamic/streaming choice for each segment.
- `nextjs-authentication` — authorization placement, including why layouts are not gates.
- `nextjs-middleware` — host, locale and redirect logic in front of the tree.
- `nextjs-frontend` — navigation components, links and client transitions inside the tree.
- `nextjs-data-access`, `nextjs-caching`, `nextjs-backend` — the slots this tree exposes; they own the inside of each boundary.
- `frontend-architecture` — general frontend module and state boundaries.
- `software-architecture`, `software-architecture-architecture-decisions` — module boundaries, dependency direction and decision records.
- `typescript-contracts` — shared route, param and payload contracts.
- `software-architecture-modular-monolith` (planned), `monorepo-structure` (planned) — when the app needs a larger module or workspace structure; name the gap.

## External recommendations

None. Router, tree and module decisions should rest on the project's constraints and the official Next.js documentation, not on an optional third-party recommendation.

## Sources

- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. Used for the parallel-route `default.js` requirement and the `middleware` → `proxy` boundary change. Accessed 2026-12-07.
- Next.js documentation, "Project structure" and "Layouts and pages", living documentation. Accessed 2026-12-07.
- Next.js documentation, "Route groups", "Parallel routes", "Intercepting routes" and "default", living documentation. Accessed 2026-12-07.
- Next.js documentation, "Authentication", page last updated 2026-12-03. Used for the layout authorization caveat. Accessed 2026-12-07.
- Next.js documentation, "Pages Router routing" and "App Router migration", living documentation. Accessed 2026-12-07.
- React documentation, "Server Components" and "`'use client'`", living documentation. Accessed 2026-12-07.
- web.dev, "Rendering on the web", last updated 2026-01-05. Accessed 2026-12-07.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Route tree patterns](references/route-tree-patterns.md) | Choosing groups, dynamic segments, parallel or intercepting routes, or deciding where `default.js` and segment boundaries belong |
| [Module boundaries](references/module-boundaries.md) | Defining import direction, server-only entry points, colocation, barrel policy or monorepo placement |
| [Pages-to-App interop](references/pages-to-app-interop.md) | A hybrid app needs a coexistence matrix for layouts, data functions, API routes, auth and navigation |
| [Failure modes](references/failure-modes.md) | A URL break, layout-gate assumption, route collision or feature-coupling symptom needs a cause and recovery |
| [Sources](references/sources.md) | Checking the exact routing page or version behind a convention, or recording dated evidence |
