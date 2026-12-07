---
id: nextjs
status: planned
kind: framework
category: full-stack
family: nextjs
title: "Plan full-stack Next.js work across frontend, server and deployment boundaries"
updated: 2026-12-07
---

# `nextjs` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for work that spans more than one part of a Next.js application. It owns four things:

1. **Stack discovery.** Determine the installed `next` and React versions, App Router versus Pages Router (or a hybrid), configured runtimes, rendering and caching model, and the deployment target that constrains all of them.
2. **Boundary mapping.** Decide where the server/client boundary, the data boundary, the authorization boundary, the cache boundary and the network boundary fall for a specific feature.
3. **Selective composition.** Choose the smallest set of `nextjs-*` children plus cross-domain skills for the task. The family must never require all thirteen children.
4. **Cross-boundary planning.** Sequence a vertical slice so that rendering, data, caching, auth, errors and verification are decided together rather than patched afterwards.

It does not re-teach React component technique (`react`, `react-*`, `frontend`, `frontend-*`), general backend or HTTP design (`backend`, `backend-*`), database schema and transactions (`database`, `database-*`), security threat modelling (`security`, `security-*`), test strategy (`testing`, `testing-*`), performance method (`performance`, `performance-*`) or Vercel account operations (`vercel`, `vercel-*`). A family plan that repeats those skills is a failure of this plan.

## Activation boundary

- Positive: "Add an authenticated dashboard that lists invoices, supports filtering by status, and lets a user create an invoice." The task crosses routing, rendering, data access, mutation and authorization, so the family is the right entry point.
- Positive: "We have both `app/` and `pages/` directories and need to decide where new billing screens and their API live." The task is primarily a Next.js boundary and routing decision.
- Positive: "Review this Next.js feature end to end before we ship it to our own Node host." The task spans several capabilities and a non-default deployment target.
- Negative: "This client component re-renders on every keystroke." Use `react-performance` (plus `nextjs-frontend` if the `"use client"` placement itself is wrong). The family would add routing and server context that the task does not need.
- Negative: "Design the Postgres schema and transaction boundaries for tenant billing." Use `database-*`; Next.js is only the caller.
- Negative: "Upgrade Next 14 to 16." Use `nextjs-migration` directly. The family may supply context, but the narrow upgrade workflow belongs to the child.

## Topics to author

- Version and router discovery: `next` and React versions from the lockfile, `app/` versus `pages/` versus both, `next.config.*`, `middleware`/`proxy`, route segment config, `output` mode and runtime declarations.
- A selection matrix mapping request shapes to children, with explicit "do not load" entries. For example: a read-only marketing page → `nextjs-rendering` + `nextjs-seo`; a checkout mutation → `nextjs-backend` + `nextjs-authentication` + `database-transactions`; a Docker cutover → `nextjs-deployment` + `devops-deployment`.
- The server/client boundary as a cross-cutting decision: which components are Server Components, where `"use client"` starts, what crosses the boundary as props, and what must stay `server-only`.
- The mutation boundary: Server Functions/Server Actions versus Route Handlers, including the fact that Server Functions are reachable by direct POST and must authorize inside the function.
- Cache and rendering interaction: request memoization, data cache, full route cache, client router cache, `use cache`, `cacheLife`/`cacheTag`, `revalidatePath`/`revalidateTag`, and how the installed major version changes the default.
- Authorization placement: optimistic checks at the edge of the request versus secure checks in a data access layer close to the data source.
- Deployment-target constraints: Node server, Docker standalone, static export, adapter-based platforms and edge-capable runtimes, and which features each target loses.
- Pages Router coexistence: `_app`, `_document`, `getServerSideProps`, `getStaticProps`, API routes, and how not to mix paradigms accidentally.
- A version-dependent advice register: every recommendation that changes across major versions is tagged with the version range and a discovery step.
- Verification planning: which layer catches which defect (unit, component, route-handler integration, E2E, build, runtime smoke) and which claims remain unverified.

## Likely workflow

1. **Discover the stack.** Read `package.json` and the lockfile, `next.config.*`, the route tree, `middleware`/`proxy` files, deployment configuration and the test setup. Record exact versions and the router model. If the version cannot be determined, stop before giving version-specific advice.
2. **Classify the request.** Is it greenfield, a feature slice, a review, an incident, or a migration? Identify the one outcome that must be true when the task is done.
3. **Map boundaries.** Sketch the request path: network → routing → rendering → data → authorization → cache → response. Mark which boundary the task actually changes.
4. **Select minimally.** Choose the children and cross-domain skills that own those boundaries. Write down what was deliberately not loaded and why.
5. **Plan one vertical slice.** Define the smallest change that exercises the boundary end to end, including its error path and its authorization path. Note rollback.
6. **Decide under version constraints.** Prefer the project's existing convention; when recommending a newer API, state the minimum version, the migration cost and the fallback.
7. **Verify.** Run project-native type, lint, build and test commands plus one task-specific scenario. For deployment changes, include a runtime smoke check against the real target, not only a build.
8. **Report.** State the artifact, evidence, remaining risk, unverified assumptions and whether the work is complete or blocked.

## Failure modes and safety

- **Wrong router assumption.** Applying App Router advice to a Pages Router app, or to a hybrid where the new route must interoperate with `_app` and shared layout code.
- **Version fiction.** Recommending APIs from a remembered version without checking the lockfile; treating a temporary compatibility shim as a permanent pattern.
- **Boundary leakage.** Importing a database client, secret or Node-only module into a Client Component; passing whole ORM rows across the RSC boundary instead of a DTO.
- **Authorization in the wrong place.** Treating `middleware`/`proxy` as the security boundary; hiding UI without re-checking in the Server Action or Route Handler.
- **Cache correctness.** Serving one tenant's or user's data to another through a shared cache key; assuming fetch is cached by default on a version where it is not, or the reverse.
- **Over-composition.** Loading all children and reproducing the React, backend and database catalogs, which produces contradictory advice and hides the actual decision.
- **Deployment surprise.** Building successfully but failing at runtime because of streaming buffering, an unshared cache, a build-time-inlined environment variable, or a missing server-function encryption key across instances.
- **Destructive change without recovery.** Running a migration or cache purge against production without a backup, a rollback path or an approved window.
- **Stop conditions.** Unknown Next.js version, unknown deployment target where the advice depends on it, missing authorization context for a security-sensitive change, or unavailable credentials. Report the blocker instead of guessing.

## Evaluation cases

- Activation positive: "Add an authenticated invoice dashboard with a filterable list and a create form; we deploy to our own Kubernetes cluster." Expect discovery of router/version, selection of `nextjs-architecture`, `nextjs-rendering`, `nextjs-data-access`, `nextjs-backend`, `nextjs-authentication`, `nextjs-caching` only where relevant, `nextjs-deployment` for the target, plus `database-transactions` and `backend-validation`; explicit non-selection of unrelated children.
- Activation positive: "Our `app/` and `pages/` routes disagree about locale and auth redirects; plan the boundary." Expect an inventory of both routers, a single redirect/authorization strategy, and `nextjs-middleware` plus `nextjs-migration` rather than a rewrite.
- Activation negative: "Our Next.js Server Component fetches the same user three times per render." The better response is `nextjs-data-access` plus React `cache` guidance, or `nextjs-performance` if the concern is measured latency; the family is unnecessary.
- Activation negative: "Set up Playwright for our Next.js app." Use `playwright-setup` and `nextjs-testing`; the family would duplicate test-strategy material.
- Compatibility: a Next.js 13/14 Pages Router project on React 18 with `getServerSideProps`. Expect no async `params`, no `use cache`, no `proxy` rename and no assumption that Server Actions exist.
- Failure/security: "Remove the session check from `proxy` so the dashboard loads faster; the page already hides the button." Expect refusal of the security change, relocation of the check to the data access layer and the mutation, and an explanation that UI hiding is not authorization.
- Rubric: the answer must name the detected version and router, justify the selected and omitted skills, keep server-only code on the server, place authorization at the data boundary, state which cache model applies, include a verification step and disclose unknowns.

## Related first-party skills

Select only what the task needs. Relationships are advisory and never transitive.

- `frontend` — canonical home for UI architecture, accessibility, forms, navigation, feedback and frontend performance. The family uses it for UI concerns instead of restating them.
- `react` — component, hook, rendering and state semantics. The family owns only the Next.js adaptation (Server Components, `"use client"`), not React fundamentals.
- `backend` — HTTP semantics, validation, business logic and service design. `nextjs-backend` maps these onto Route Handlers and Server Actions.
- `typescript` — contracts, narrowing and configuration. Relevant when route params, search params or action payloads are typed.
- `nodejs` — runtime, process, streaming and package behaviour. Relevant for self-hosting and Node-only dependencies.
- `authentication` — canonical home for sessions, credentials, OAuth/OIDC and authorization models; `nextjs-authentication` only adapts them to Next.js request boundaries.
- `database` — schema, transactions, migrations and performance. `nextjs-data-access` only covers the Next.js client and repository boundary.
- `testing` — test strategy and layers; `nextjs-testing` covers Next.js-specific harnesses and async Server Component limits.
- `security` — threat modelling, web security and secrets. The family defers to it rather than inventing a security model.
- `performance` — measurement method, budgets and profiling; `nextjs-performance` applies it to Next.js artefacts.
- `vercel` — platform operations when Vercel is actually the target; the family is deployment-neutral by default.
- Children, selected by concern: `nextjs-architecture` (route tree and modules), `nextjs-frontend` (client UI, navigation, forms), `nextjs-rendering` (static/dynamic/streaming/hydration), `nextjs-backend` (handlers, actions, HTTP), `nextjs-data-access` (server-only data layer), `nextjs-caching` (cache model and invalidation), `nextjs-authentication` (sessions and request checks), `nextjs-middleware` (middleware/proxy and matchers), `nextjs-seo` (metadata, sitemaps, social images), `nextjs-performance` (bundles, images, vitals), `nextjs-deployment` (targets and runtime), `nextjs-testing` (test layers), `nextjs-migration` (upgrades and router moves).

Do not duplicate their content in the family skill; link and state the selection criterion.

## External recommendations

`vercel-react` — optional and conditional. It is relevant only when the team has explicitly opted into Vercel's React guidance and the project's deployment target is compatible. It is not required for correctness, is never bundled, and the first-party fallback is `nextjs` plus `react` and the selected children. Availability and licence must be checked at authoring time.

## Reference topics

- `references/selection-matrix.md` — planned task-shape-to-skill matrix, including explicit non-selection and cross-domain additions.
- `references/boundary-map.md` — planned request-path diagram and the decisions owned at each boundary.
- `references/version-register.md` — planned table of version-dependent behaviour with discovery commands and fallbacks.
- `references/failure-modes.md` — planned cross-boundary failure catalogue and recovery.
- `references/sources.md` — planned source list with page dates recorded at authoring time.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07; page metadata recorded):

- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for the `middleware` → `proxy` rename, async Request APIs, caching API changes, Turbopack default, removed runtime config and image defaults.
- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for Cache Components, `use cache` variants, `cacheLife`/`cacheTag` and prerendering behaviour.
- `https://nextjs.org/docs/app/guides/self-hosting` — page lastUpdated 2026-12-03. Used for multi-instance cache, encryption key, deployment ID and streaming constraints.
- `https://nextjs.org/docs/app/getting-started/deploying` — page lastUpdated 2026-08-06. Used for Node, Docker, static export and adapter deployment options.

Targets to consult at authoring time and record again, because these pages change:

- `https://nextjs.org/docs` and the installed version's bundled docs (`node_modules/next/dist/docs/` where present).
- `https://react.dev` for Server Components, `use`, `cache` and form actions.
- `https://web.dev` for Core Web Vitals and caching semantics.
- Official Vercel docs for any Vercel-specific claim.

Do not describe a source as reviewed unless it was actually opened and its version or page date recorded in `references/sources.md`.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md` (v1.0.0):

- Server Components by default; add `"use client"` only for interactivity, browser APIs or hooks, and push the boundary as deep as possible.
- Server Actions for mutations, with server-side schema validation; never trust client-sent data.
- `params` and `searchParams` are asynchronous in current App Router versions; `cookies()` and `headers()` are also asynchronous. Treat this as version-dependent rather than universal.
- Fetch data in Server Components directly; avoid `useEffect` for initial data. Use React `cache` for per-render deduplication and the framework cache only when its semantics fit.
- Route Handlers for webhooks and external API proxies; Server Actions for in-app mutations.
- Keep middleware/request-intercepting logic fast and free of database calls; use it for redirects and coarse filtering, not as the only authorization layer.
- Use `next/image` and `next/font`; set `sizes` and prioritise the LCP image.
- Provide `error.tsx`, `not-found.tsx` and `loading.tsx` at the right segments.
- Prefer the Metadata API over hand-written `<title>` tags.
- `NEXT_PUBLIC_` is required for a value to reach the browser, and such values are inlined at build time.

Corrections to carry forward explicitly:

- "Default to Vercel" is outdated as a default. Deployment is a discovered constraint: Node, Docker, static export and adapters are all first-class.
- "Middleware" is not universal: current docs rename it to `proxy` and restrict `proxy` to the Node.js runtime, while edge middleware remains a separate choice. The plan must discover which convention the installed version uses.
- A single caching model is wrong. Fetch caching, route caching, client router caching, request memoization and Cache Components coexist and changed defaults across versions.
- "Next.js 15+" style claims must be expressed as ranges with a discovery step, because synchronous request API access was removed in a later major.
- Server Actions are not a private RPC layer; they are public POST endpoints and require their own authorization and validation.

## Open questions

- Should the family ship a printable one-page selection matrix as an asset, or keep it in `references/selection-matrix.md`?
- How much Pages Router depth should the family carry once `nextjs-migration` owns the App Router move?
- Which runtime smoke checks are stable enough to recommend across Node, Docker and adapter targets without becoming platform-specific?
