---
name: nextjs
description: "Use for broad Next.js work that crosses more than one concern: planning an authenticated dashboard, adding a feature that spans routing, rendering, data, mutations and caching, reviewing a Next.js slice before release, or deciding which Next.js capability applies. Entry point to the thirteen nextjs capabilities; discovers the installed version, router model and deployment target first, maps boundaries, then selects the smallest useful set instead of loading the whole family."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: framework
---

# Next.js

## Purpose and activation

Plan and review Next.js work at the level where routing, rendering, data access, mutation, caching, authorization and deployment meet. The family exists because these decisions are coupled: a caching choice changes what authorization must re-check, a client boundary decides what may cross into the browser, and a deployment target decides which caching and streaming behavior is real. Fixing each concern locally produces a feature that builds but leaks data, serves stale tenants or fails only in production.

The outcome is a scoped Next.js design with a recorded version and router model, a boundary map, the minimum set of `nextjs-*` capabilities plus cross-domain skills, one vertical slice including loading, empty, error, unauthorized and success paths, and verification against the project's real build and target.

Activate when:

- the request is broad ("build the billing area", "review this feature end to end") and no single Next.js concern owns it;
- several concerns interact: routing, rendering, server data, mutations, caching, authorization and deployment;
- a feature must work across `app/` and `pages/`, or the router choice for new work is unresolved;
- the deployment target constrains the design (self-hosted Node, Docker, static export, adapter platform);
- the same symptom could belong to rendering, caching, data access or authorization.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow bug.

## When not to use

- A component re-renders too often or an effect misbehaves: use `react-performance` or `react-hooks`; add `nextjs-frontend` only if `"use client"` placement is the cause.
- A measured bundle, image or Core Web Vitals problem exists: use `nextjs-performance` with measurement evidence.
- The task is only a version upgrade or Pages-to-App move: use `nextjs-migration`; this family may supply context but not the procedure.
- The task is one route's static/dynamic choice: use `nextjs-rendering`.
- The task is cache tags, lifetimes or invalidation: use `nextjs-caching`.
- The task is a session library, OAuth flow or authorization model: use `authentication` (planned; with `nextjs-authentication` only for request-boundary adaptation).
- The task is schema, transactions, query plans or business rules: use `database` or `backend` (planned); Next.js is only the caller.
- The task is test strategy, Playwright setup or CI design: use `testing` (planned) or `playwright-setup` (planned); `nextjs-testing` only adapts the harness.
- The task is Vercel account, project or billing operations: use `vercel` (planned) when ready.
- A production incident is active: stabilize and roll back first; return to design after recovery.

## Project discovery

Record evidence, not a memory of "current Next.js". Every version-dependent claim later needs the minimum version, the discovery step and the fallback.

| Area | Evidence to collect |
|---|---|
| Versions | `node -p "require('next/package.json').version"`, the same for `react` and `react-dom`, the lockfile, and `pnpm why next react react-dom` (or the package-manager equivalent). Note canary, RC, duplicate React copies and pinned forks. |
| Router model | `app/`, `pages/`, `src/app/`, `src/pages/`, or a hybrid. List which URLs each router owns and where the two overlap. |
| Request interception | Root `proxy.ts` or `middleware.ts`, its matcher, runtime and what it redirects, rewrites or sets headers for. Record which name the installed version exports. |
| Configuration | `next.config.*`: `output`, `cacheComponents`, `turbopack`/webpack, `reactCompiler`, `images`, `experimental` flags, redirects, rewrites, headers. |
| Rendering and caching | Route segment config (`dynamic`, `revalidate`, `fetchCache`), `"use cache"`, `cacheLife`/`cacheTag`, `revalidatePath`/`revalidateTag`, and whether defaults are version-specific. |
| Data and mutations | Server Components versus client fetching, the server-only data layer, ORM/client, Server Functions versus Route Handlers, validation location. |
| Authorization | Session mechanism, where the check runs today (proxy, layout, page, data layer, mutation), and whether UI hiding is the only control. |
| Deployment target | `output` mode, Dockerfile or platform adapter, Node version, environment-variable source, number of instances, shared cache and encryption-key handling. |
| Quality gates | The exact type-check, lint, test, build and preview commands CI enforces; whether a runtime smoke test against the real target exists. |
| Acceptance | The observable outcome and evidence: a test, a recorded interaction, a build artifact, a request trace or a runtime smoke check. |

If the Next.js major, router model or deployment target cannot be established where the advice depends on it, stop and report the missing evidence. Do not present a conditional guess as verified.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed.
2. **Discover the stack.** Complete the table above and record exact versions. Capture a baseline check on the unmodified tree.
3. **Classify the request.** Greenfield, feature slice, review, incident or migration. Name the single outcome that defines done.
4. **Map boundaries.** Trace the request: network → routing → rendering → data → authorization → cache → response. Mark only the boundaries the task changes, using the reference map when the path is unclear.
5. **Select minimally.** Use the child table below. Record why each selected child is needed and why each adjacent child is not. A narrow slice loads two or three children, not thirteen.
6. **Plan one vertical slice.** Include the authorization path and the error path, not only the happy path. Name the rollback.
7. **Decide under version constraints.** Prefer the project's existing convention. For a newer API, state the minimum version, migration cost, interop with the current tree and fallback.
8. **Verify and report.** Run project-native checks plus one task-specific scenario. For deployment changes, smoke-test the real target. Report evidence, unknowns and residual risk.

### Child selection

All thirteen children are independently selectable; never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `nextjs-architecture` | Route tree, layouts, route groups, router coexistence or feature-module boundaries shape the task. | The route shape is settled and only one page's behavior changes. | `nextjs-rendering`, `nextjs-frontend` |
| `nextjs-frontend` | Client Components, navigation, forms, pending or optimistic UI inside the App Router are central. | The issue is server data, cache semantics or render strategy. | `nextjs-data-access`, `nextjs-caching` |
| `nextjs-rendering` | Static versus dynamic output, streaming, PPR/Cache Components shells, Suspense or hydration per segment. | The output mode is fixed and the question is cache lifetime or invalidation. | `nextjs-caching` |
| `nextjs-data-access` | A server-only data layer, DTOs, request deduplication, repository boundaries or ORM calls in Server Components. | The question is schema, transactions or query performance. | `database`, `database-transactions` (planned) |
| `nextjs-backend` | Route Handlers, Server Functions, webhooks, HTTP semantics or mutation shape. | Business rules, validation mechanics or service design dominate. | `backend` (planned), `backend-validation` (planned) |
| `nextjs-caching` | Cache keys, tags, lifetimes, revalidation strategy or `use cache` design. | The question is whether a route is static at all. | `nextjs-rendering` |
| `nextjs-authentication` | Sessions, cookies, redirects and request-boundary authorization placement in Next.js. | The task is identity-provider choice, credential design or policy model. | `authentication` (planned), `authentication-authorization` (planned) |
| `nextjs-middleware` | `proxy`/`middleware`, matchers, host or locale routing, coarse redirects and headers. | The goal is to make request interception the only authorization gate. | `nextjs-authentication` plus the data layer |
| `nextjs-seo` | Metadata, canonical URLs, sitemaps, robots or social images for crawlable routes. | The surface is authenticated and not intended for crawlers. | Do not load |
| `nextjs-performance` | A measured bundle, image, font or Core Web Vitals problem must be diagnosed. | No measurement or budget exists yet. | Fix correctness, then measure |
| `nextjs-deployment` | Target choice, runtime, self-hosting, Docker, static export or adapter constraints. | The target is fixed and unchanged. | `devops-deployment` for the rollout |
| `nextjs-testing` | Next-specific harnesses, async Server Component tests, route-handler or E2E layer selection. | The need is generic test strategy or tool setup. | `testing` (planned), `playwright-setup` (planned) |
| `nextjs-migration` | A version upgrade, Pages-to-App move or codemod sequence. | The work is greenfield or a normal feature slice. | `nextjs-architecture` for target shape |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `backend-validation` (planned) and `database-transactions` (planned) for a mutation with input contracts and multi-row invariants; `authentication-authorization` (planned) for policy design beyond Next.js placement.
- `devops-deployment` for rollout, health checks and rollback; `vercel` (planned) only when Vercel is the confirmed target.
- `security` for threat modelling, secrets, CSRF or dependency risk; `performance` for measurement method and budgets.
- `react` and `react-rendering` for component, hook and hydration semantics; `frontend` and `frontend-*` for UI, forms, feedback and accessibility method.
- `typescript` or `typescript-contracts` for route, param and payload contracts; `nodejs` for self-hosted runtime behavior.
- `database` for schema and query design; `testing` (planned) for strategy and CI.

## Boundaries and sequencing

The family owns the seams, not the inside of each child:

| Boundary | Decision the family records | Detailed owner |
|---|---|---|
| Network and host | Which host, scheme, locale and redirect reach which router. | `nextjs-middleware` |
| Routing | Which router owns the URL and which segment renders it. | `nextjs-architecture` |
| Rendering | What is prerendered, per-request, streamed or client-rendered. | `nextjs-rendering` |
| Data | Where server-only data is read, shaped and deduplicated. | `nextjs-data-access` |
| Mutation | Server Function or Route Handler, validation and idempotency. | `nextjs-backend` |
| Authorization | Which check protects the data read and the mutation, not just the UI. | `nextjs-authentication` |
| Cache | What may be shared, keyed and invalidated, and for how long. | `nextjs-caching` |
| Delivery | Which runtime and target preserve the chosen behavior. | `nextjs-deployment` |

Sequence one vertical slice: choose the route and rendering intent, define the server data function and its DTO, place authorization at that function and at every mutation, decide cacheability and invalidation, add loading/error/not-found boundaries, then verify. Do not decide caching before authorization, and do not decide rendering before knowing whether the data is per-user.

## Correctness, security, performance and accessibility

- **Version before API.** Async `params`, `searchParams`, `cookies()` and `headers()`; `proxy` versus `middleware`; `revalidateTag` profiles; `cacheComponents`; React Compiler and Turbopack availability all depend on the installed major. State the range and the discovery step.
- **Server is the trust boundary.** Server Functions are public POST endpoints. Authorize and validate inside each function. Never treat a hidden button, a layout gate or a proxy redirect as authorization.
- **Cache keys carry identity.** A shared cache entry must never mix users or tenants. Record the key inputs (URL, locale, tenant, session scope) and invalidate on mutation.
- **The client boundary is a data boundary.** Pass narrow serializable DTOs, keep secrets and server-only modules on the server, and use `server-only` to make leakage a build error.
- **Errors are part of the route.** `error.tsx`, `not-found.tsx`, `loading.tsx` and parallel-route `default.js` belong to the design, not to cleanup.
- **Accessibility survives the framework.** Loading and error states need accessible announcements, focus retention and no fake controls; navigation must move focus and preserve scroll expectations.
- **Measure at the target.** A successful build is not a runtime pass. Check streaming buffering, shared cache, environment inlining and server-function keys on the real deployment.
- **Prefer the existing convention.** A new pattern needs a reason and an owner; do not rewrite working routing or caching to match a newer tutorial.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Wrong router assumption | Re-inventory `app/` and `pages/`; restate which router owns the URL before applying any file convention. |
| Version fiction | Check the lockfile and the installed docs; downgrade the recommendation or state the upgrade prerequisite. |
| Boundary leakage | Move the fetch or secret to the server, return a plain DTO, and make the server-only import fail the build. |
| Authorization only in proxy or layout | Relocate the check to the data function and every mutation; add negative tests for forbidden reads and writes. |
| Cache correctness | Name the cache scope and key; add tenancy to the key and invalidate on mutation; test two users and two tenants. |
| Over-composition | Return to the selection table and justify each loaded child by a concrete artifact or check. |
| Deployment surprise | Reproduce on the target: multi-instance cache, streaming proxy, inlined env, missing encryption key, wrong runtime. |
| Destructive change without recovery | Stop; require a backup, a rollback path and an approved window before migration or cache purge. |
| Unknown version, target or authorization context | Report `blocked`, name the missing evidence and the smallest decision needed; do not guess. |

The cross-boundary catalogue with symptoms and evidence lives in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm test
pnpm build
pnpm start   # or the target's preview/smoke command
```

Add task-specific evidence: a request trace for the changed route, an authorization-negative request, a two-tenant cache check, a direct-load and client-navigation check, a loading/error/not-found observation, and a runtime smoke test when deployment changes. For a review, state severity and evidence per finding.

Complete when:

- the Next.js and React versions, router model, interception file and deployment target are recorded with evidence;
- the boundary map names what changed and which child owns each boundary;
- selected and deliberately omitted capabilities are justified;
- server-only code and secrets stay server-side, and authorization is enforced at data and mutation boundaries;
- the applicable cache model, key scope and invalidation path are explicit;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- the relevant checks ran and their results are reported;
- unknowns and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory. All thirteen `nextjs-*` children are ready. Cross-domain skills marked `(planned)` are not implemented; apply this family's method and record the gap.

- Children: `nextjs-architecture`, `nextjs-frontend`, `nextjs-rendering`, `nextjs-backend`, `nextjs-data-access`, `nextjs-caching`, `nextjs-authentication`, `nextjs-middleware`, `nextjs-seo`, `nextjs-performance`, `nextjs-deployment`, `nextjs-testing`, `nextjs-migration` — select with the table above.
- `react`, `react-rendering`, `frontend`, `frontend-architecture`, `frontend-accessibility` — component, rendering, UI, module and accessibility method. The family owns only the Next.js adaptation.
- `typescript`, `typescript-contracts` — route, param, payload and DTO contracts.
- `nodejs` — self-hosted runtime, process, streaming and package behavior.
- `database`, `security`, `performance`, `devops`, `devops-deployment`, `software-architecture` — canonical homes for schema, threat modelling, measurement, operations, rollout and architecture decisions.
- `backend` (planned) — HTTP, validation and service design mapped by `nextjs-backend`.
- `authentication` (planned) — canonical session and authorization model adapted by `nextjs-authentication`.
- `testing` (planned), `playwright-setup` (planned), `database-transactions` (planned), `backend-validation` (planned), `authentication-authorization` (planned), `vercel` (planned), `monorepo-structure` (planned) — name the gap rather than inventing the procedure.

## External recommendations

- `vercel-react` — optional and conditional. Use only when the team has explicitly opted into external recommendations, its licence and supported versions have been checked, and the project's deployment target is compatible. It is never bundled and never required. First-party fallback: this family plus `react` and the selected children.

No other external skill is recommended for Next.js family work.

## Sources

- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. Used for async request APIs, `proxy`, caching changes, Turbopack, removed runtime config and image defaults. Accessed 2026-12-07.
- Next.js documentation, "Caching", page last updated 2026-12-03. Used for Cache Components, `use cache`, `cacheLife` and `cacheTag`. Accessed 2026-12-07.
- Next.js documentation, "Self-Hosting", page last updated 2026-12-03. Used for multi-instance cache, encryption key and streaming constraints. Accessed 2026-12-07.
- Next.js documentation, "Deploying", page last updated 2026-08-06. Used for Node, Docker, static export and adapter targets. Accessed 2026-12-07.
- Next.js documentation, "Authentication", page last updated 2026-12-03. Used for layout limitations and authorization placement. Accessed 2026-12-07.
- React documentation, "Server Components", "`'use client'`", "`cache`" and "`use`", living documentation. Accessed 2026-12-07.
- MDN, "HTTP caching" and "Cache-Control", living documentation. Accessed 2026-12-07.
- web.dev, "Rendering on the web" (last updated 2026-01-05) and "Web Vitals" (last updated 2024-10-31). Accessed 2026-12-07.

The dated register with per-claim page dates is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Selection matrix](references/selection-matrix.md) | Choosing among the thirteen children, justifying a non-selection, or composing a task shape such as a dashboard or a checkout mutation |
| [Boundary map](references/boundary-map.md) | Tracing the request path, placing the server/client, mutation, authorization or cache boundary, or planning a vertical slice |
| [Version register](references/version-register.md) | A recommendation depends on the installed major, or you must state a minimum version, discovery command and fallback |
| [Failure modes](references/failure-modes.md) | A cross-boundary symptom needs a cause, a recovery path and the evidence that proves the fix |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a claim, or recording dated evidence |
