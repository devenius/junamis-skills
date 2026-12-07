# Next.js selection matrix

## When to load this reference

Load when a Next.js request is broad enough that several capabilities could apply, when you must justify why a capability is **not** loaded, or when composing a task shape. Do not load it to justify loading the family wholesale.

## Selection procedure

1. **Name the outcome and the route.** "Invoice dashboard at `/invoices`, filterable, create action, tenant-scoped" is scoped. "Improve the app" is not.
2. **Trace one request.** Network → routing → rendering → data → authorization → cache → response. Every boundary the task changes needs exactly one owner.
3. **Separate framework adaptation from general concern.** React state, HTTP semantics, SQL transactions and test strategy belong to cross-domain skills; a `nextjs-*` child owns how Next.js expresses them.
4. **Cap the set.** Two or three children is typical for a feature slice. More than five needs an explicit reason per child.
5. **Record the non-selection.** For each adjacent child, write one line: "not loaded because the rendering output is fixed and the question is cache lifetime."
6. **Check readiness.** All thirteen `nextjs-*` children are ready. Cross-domain skills marked `(planned)` are not implemented; name the gap.
7. **Sequence the slice.** Route and render intent, data function and DTO, authorization, cache, boundaries, verification.

## Task-shape matrix

| Task shape | Select | Add cross-domain | Deliberately leave out |
|---|---|---|---|
| Authenticated dashboard with filters and a create form | `nextjs-architecture`, `nextjs-rendering`, `nextjs-data-access`, `nextjs-backend`, `nextjs-authentication`, `nextjs-caching` where cache policy is real | `database-transactions`, `backend-validation` (planned), `typescript-contracts` | `nextjs-seo`, `nextjs-performance` without measurement |
| Read-only marketing page with metadata and images | `nextjs-rendering`, `nextjs-seo`, `nextjs-performance` only with a budget | `frontend`, `frontend-accessibility`, `performance` | `nextjs-authentication`, `nextjs-backend`, `nextjs-data-access` |
| Checkout mutation with money and stock invariants | `nextjs-backend`, `nextjs-authentication`, `nextjs-data-access` | `backend-validation` (planned), `database-transactions` (planned), `security` | `nextjs-seo`, `nextjs-performance` |
| Hybrid `app/` + `pages/` with conflicting redirects | `nextjs-architecture`, `nextjs-middleware`, `nextjs-migration` | `frontend` for shared navigation method | A full rewrite; `nextjs-deployment` unless the target changes |
| Cache serves one tenant's data to another | `nextjs-caching`, `nextjs-data-access`, `nextjs-authentication` | `security` | `nextjs-rendering` unless the output mode is also wrong |
| Bundle or image regression with a measured budget | `nextjs-performance`, `nextjs-frontend` only if the client boundary is implicated | `performance` | `nextjs-caching`, `nextjs-backend` |
| Next 14 → 16 upgrade | `nextjs-migration` as the owner; `nextjs-caching` and `nextjs-middleware` for changed semantics | `devops-deployment` for rollout | This family as a procedure; it supplies context only |

## Child matrix

| Child | Select when | Do not select when |
|---|---|---|
| `nextjs-architecture` | Route tree, layouts, groups, parallel/intercepting routes, router coexistence or module direction is the decision. | The tree is settled and one page's behavior changes. |
| `nextjs-frontend` | Client Components, navigation, forms, pending/optimistic UI or client-side transitions are central. | Server data, cache or render strategy is the question. |
| `nextjs-rendering` | Static/dynamic/streaming/PPR choice, Suspense, hydration or async request APIs per segment. | Output mode is fixed; cache lifetime or tags are the question. |
| `nextjs-data-access` | Server-only data layer, DTO shape, deduplication, repository boundary or ORM calls in Server Components. | Schema, transactions or query plans dominate. |
| `nextjs-backend` | Route Handlers, Server Functions, webhooks, HTTP semantics or mutation shape. | Business rules or validation mechanics belong to backend skills. |
| `nextjs-caching` | Cache keys, tags, lifetimes, `use cache`, `cacheLife`/`cacheTag`, revalidation strategy. | The question is whether the route is static at all. |
| `nextjs-authentication` | Sessions, cookies, redirects, CSRF and authorization placement at Next.js request boundaries. | Identity-provider choice or policy model is the question. |
| `nextjs-middleware` | `proxy`/`middleware`, matchers, host or locale routing, coarse redirects and headers. | The intent is to make interception the only authorization gate. |
| `nextjs-seo` | Metadata, canonical URLs, sitemaps, robots, social images for crawlable routes. | The surface is authenticated and not for crawlers. |
| `nextjs-performance` | A measured bundle, image, font, hydration or Core Web Vitals problem. | No measurement or project budget exists. |
| `nextjs-deployment` | Target choice, runtime, self-hosting, Docker, static export or adapter constraints. | The target is fixed and unchanged. |
| `nextjs-testing` | Next-specific harness, async Server Component tests, route-handler or E2E layer selection. | Generic test strategy or tool setup is the need. |
| `nextjs-migration` | Version upgrade, Pages-to-App move or codemod sequence. | The work is greenfield or a normal feature. |

## Cross-domain additions

| Concern | Ready skill | Planned skill to name, not invent |
|---|---|---|
| Input validation and payload contracts | `typescript-contracts` | `backend` (planned), `backend-validation` (planned) |
| Multi-row invariants and isolation | `database` | `database-transactions` (planned) |
| Authorization policy and session model | `security` | `authentication` (planned), `authentication-authorization` (planned) |
| Rollout, health checks, rollback | `devops`, `devops-deployment` | — |
| Measurement and budgets | `performance`, `react-performance` | `frontend-performance` (planned) |
| Test strategy and browser tooling | `react-testing` for component harnesses | `testing` (planned), `playwright-setup` (planned), `frontend-testing` (planned) |
| UI, modules and platform | `frontend`, `frontend-accessibility`, `software-architecture`, `devops-deployment` | `ui-ux-design` (planned), `monorepo-structure` (planned), `vercel` (planned) |

## Non-selection rules

- **No SEO for private surfaces.** Crawlable, shareable pages need `nextjs-seo`; an authenticated dashboard does not.
- **No performance without evidence.** A build log or a hunch is not a profile; load `nextjs-performance` after a measurement or stated budget.
- **Rendering before caching.** Rendering owns "is this route static?"; caching owns lifetime, key and invalidation.
- **No architecture for a settled tree.** If the URL, layout and module exist, architecture has nothing to decide.
- **No migration for greenfield.** Migration moves working code and URLs; architecture owns the target shape.
- **No database or testing by default.** Load `database` when schema or transactions change, and `nextjs-testing` only when a new Next.js-specific layer is needed.

## Worked example

Request: "Add an authenticated invoice dashboard with a status filter and a create form; we deploy to our own Kubernetes cluster."

- Discovery: Next 16, React 19.2, App Router only, `proxy.ts` present, Postgres via an ORM, no shared cache.
- Selected: `nextjs-architecture`, `nextjs-rendering`, `nextjs-data-access`, `nextjs-backend`, `nextjs-authentication`, `nextjs-caching` to record the route is intentionally uncached, `nextjs-deployment` for the target smoke. Cross-domain: `database-transactions` (planned), `backend-validation` (planned), `typescript-contracts`, `devops-deployment`.
- Not selected: `nextjs-seo` (private), `nextjs-performance` (no measurement), `nextjs-middleware` (proxy unchanged), `nextjs-migration` (greenfield), `nextjs-testing` (existing harness covers the layer).
- Slice: list with a `searchParams` filter, tenant-scoped server function and DTO, create action with validation and transaction, authorization-negative test, loading/empty/error boundaries, two-replica Kubernetes smoke.

## Selection checklist

- [ ] Outcome, route and target are written.
- [ ] Each changed boundary has one owner.
- [ ] Every selected child changes an artifact or a check.
- [ ] Every adjacent child has a non-selection reason.
- [ ] Planned skills are named gap.
- [ ] The first slice is vertical and includes the unauthorized path.
- [ ] Verification names commands and the target smoke.

## Sources

- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js documentation, "Caching", page last updated 2026-12-03. https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js documentation, "Deploying", page last updated 2026-08-06. https://nextjs.org/docs/app/getting-started/deploying — accessed 2026-12-07.
- Next.js documentation, "Authentication", page last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Repository composition model, `docs/composition.md`, read 2026-12-07.
