---
id: nextjs-migration
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js migration: router moves, major upgrades, behaviour changes and regression"
updated: 2026-12-07
---

# `nextjs-migration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Moving a Next.js application from one router or major version to another without breaking URLs, rendering, caching, authentication or deployment. It covers both axes:

1. **Router migration** — Pages Router to App Router, including incremental coexistence, data-fetching translation and layout replacement.
2. **Version upgrade** — major-version behaviour changes, codemods, removed APIs and the regression work that codemods cannot do.

It owns:
- A migration inventory: routes, data-fetching functions, custom `_app`/`_document`, API routes, middleware/proxy, image and font usage, metadata, tests and deployment configuration.
- Pages Router to App Router translation: `getServerSideProps`, `getStaticProps`, `getStaticPaths`, `next/head`, `next/router`, `_app` providers, `_document` markup and API routes.
- Incremental strategies: route-by-route moves, rewrites for coexistence, shared design system, and the point at which a rewrite is safer than an in-place move.
- Major-version change registers: async Request APIs, caching defaults, cache API signatures, middleware/proxy rename, runtime changes, removed configuration, image defaults, lint removal and minimum Node/React/TypeScript versions.
- Codemod use and limits: running the official codemod, inspecting its output, and handling unsafe casts or unresolved markers.
- Behavioural regression risk: caching, revalidation, cookies, redirects, status codes, metadata, streaming and hydration.
- Data and auth migration: session format changes, cookie compatibility, and coordinated deploys.
- Rollback and forward-fix planning: dual-running, feature flags, database compatibility and asset skew.
- Verification: build, type, lint, route manifest, browser journeys, cache behaviour and runtime smoke tests.
- Documentation and handoff: what changed, what remains, and who owns it.

It does not own greenfield route design (`nextjs-architecture`), generic refactoring technique (`software-engineering-refactoring`), deployment execution (`nextjs-deployment`, `devops-deployment`) or rollback procedure (`reliability-rollback`). It sequences those around the migration.

## Activation boundary

- Positive: "Move a 200-route Pages Router app to App Router over two quarters without a rewrite." Expect an inventory, a strangler plan, coexistence rules and a per-route acceptance check.
- Positive: "Upgrade Next.js 14 to 16 and React 18 to 19." Expect a change register, codemod plan, async API migration, caching review and a regression suite.
- Positive: "We renamed `middleware.ts` to `proxy.ts` and lost edge behaviour." Expect a version/runtime diagnosis and a rollback to `middleware` if edge is required.
- Negative: "Design the route tree for a new app." Use `nextjs-architecture`.
- Negative: "Refactor a large module for readability." Use `software-engineering-refactoring`.
- Negative: "Cut over DNS and roll back if needed." Use `nextjs-deployment` and `reliability-rollback`.

## Topics to author

- Inventory technique: enumerate routes from the file tree and build output, map data-fetching functions, layouts, metadata, API routes, middleware/proxy and tests.
- Router translation table: `getServerSideProps` → async Server Component plus DAL; `getStaticProps` → static rendering plus revalidation; `getStaticPaths` → `generateStaticParams`; `next/head` → Metadata API; `next/router` → `next/navigation`; `_app` → root layout/providers; `_document` → layout HTML.
- Coexistence rules: one router per URL, shared component library, no duplicate global CSS, consistent auth and redirects, and a clear ownership boundary.
- Incremental sequencing: lowest-risk routes first, shared infrastructure second, high-traffic or auth-critical routes last; measure at each step.
- Rewrites and redirects to bridge old and new paths during the move.
- Version change register: async `params`/`searchParams`/`cookies`/`headers`/`draftMode`; removal of synchronous access; caching default changes; `revalidateTag` signature; `updateTag`/`refresh`; `middleware` → `proxy`; runtime config removal; `next lint` removal; image defaults; parallel route `default.js`; minimum Node/React/TypeScript versions.
- Codemods: which official codemods exist, what they change, and why their output must be reviewed rather than trusted.
- React upgrade coupling: React 19 hooks, `useActionState`, types, and peer dependency resolution.
- Caching regression: routes that change from static to dynamic or the reverse, and how to detect it before production.
- Authentication regression: cookie name/format changes, session invalidation, and cross-version deploys.
- Image and font regression: changed defaults, local patterns, quality restrictions and optimiser behaviour.
- Test migration: replacing framework mocks, adding E2E for moved routes, and updating snapshots deliberately.
- Rollback design: reversible deploy, database compatibility window, feature flags and a documented stop condition.
- Communication: route ownership, migration status board and a definition of done per route.

## Likely workflow

1. **Discover.** Record current and target versions, routers, React version, build tool, hosting, route count, data-fetching patterns and test coverage.
2. **Read the upgrade guides for every crossed major.** Build a change register with impact, detection method and owner. Do not rely on memory or a single blog post.
3. **Choose the strategy.** In-place incremental move, parallel app, or rewrite. Justify with route count, coupling, traffic risk and team capacity.
4. **Establish the baseline.** Capture build output, route manifest, key response headers, Web Vitals, test results and error rates before changing anything.
5. **Migrate infrastructure first.** Root layout, providers, styling, auth, data access and test harness. Then move routes in small batches.
6. **Run codemods with review.** Inspect every change, resolve `UnsafeUnwrapped` casts and error markers rather than suppressing them.
7. **Verify each batch.** Compare URLs, status codes, metadata, cache headers, auth behaviour and browser journeys against the baseline.
8. **Cut over with a rollback path.** Keep the previous deployment runnable, watch error and cache metrics, and document the stop condition.
9. **Close out.** Remove dead Pages Router code, update documentation, delete compatibility shims and record remaining differences.

## Failure modes and safety

- **Big-bang rewrite.** All routes moved at once, with no baseline and no rollback.
- **URL drift.** Route moves that change public URLs without redirects, canonical updates or sitemap changes.
- **Silent rendering change.** A route that was static becomes dynamic, or the reverse, changing cost and freshness.
- **Cache regression.** Default fetch or route caching differs after the upgrade, producing stale or unexpectedly dynamic pages.
- **Async API leftovers.** Synchronous `params`, `cookies()` or `headers()` access that worked during a compatibility period and fails later.
- **Middleware/proxy confusion.** Renaming without checking runtime support, losing edge behaviour or redirects.
- **Auth breakage.** Cookie or session format changes that log users out or, worse, accept invalid sessions.
- **Codemod over-trust.** Unreviewed automated edits, suppressed type errors and unresolved `TODO` markers shipped to production.
- **Test erosion.** Deleting failing tests instead of updating them to the new behaviour.
- **Dependency deadlock.** React, types, ESLint and framework peer ranges incompatible, resolved with force flags that hide the problem.
- **Deployment coupling.** A schema or session change deployed before the code that supports it.
- **Stop conditions.** No baseline, no rollback path, unknown target version, or an upgrade guide that has not been read for a crossed major.

## Evaluation cases

- Activation positive: "Migrate a Pages Router app with 80 routes, `getServerSideProps`, `next/head` and `_app` providers." Expect an inventory, coexistence rules, a translation table, batched sequencing, baseline capture and per-batch verification.
- Activation positive: "Upgrade across two majors; some pages silently became dynamic." Expect a change register, cache-default analysis, route-level header comparison and a fix that restores the intended output.
- Activation positive: "The codemod replaced `middleware.ts` with `proxy.ts` but we rely on edge." Expect a runtime check, a revert to middleware where required, and a note that the rename is not unconditional.
- Activation negative: "Restructure our feature folders for clarity." Use `software-engineering-refactoring` and `nextjs-architecture`.
- Activation negative: "Move our hosting provider." Use `nextjs-deployment`; a migration of platform is not a framework migration.
- Compatibility: a Next.js 12/13 app on React 17 with custom Babel and a custom server. Expect extra discovery: unsupported jump path, intermediate upgrades, and no assumption that the latest codemod handles it.
- Failure/security: "Ship the auth cookie format change and the new deploy at the same time; rollback is just redeploying." Expect a challenge: old and new sessions may be incompatible, rolling deploys overlap, and a compatibility window or forced re-login plan is needed.
- Rubric: the answer must inventory the app, read the relevant upgrade guides, choose and justify a strategy, capture a baseline, sequence infrastructure before routes, review codemod output, verify behaviour per batch, and define rollback and stop conditions.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-architecture` — owns the target route tree; migration owns the path to it.
- `nextjs-rendering` — owns static/dynamic/streaming semantics that migrations often change.
- `nextjs-caching` — owns cache semantics affected by version upgrades.
- `nextjs-authentication` — owns session compatibility during a cutover.
- `nextjs-deployment` — owns the deploy, runtime and rollback mechanics.
- `nextjs-testing` — owns the regression suite that proves parity.
- `software-engineering-refactoring` — canonical incremental refactoring and characterization tests.
- `software-engineering-dependency-management` — peer ranges, lockfiles and upgrade order.
- `project-discovery-compatibility` — for legacy version and constraint discovery.
- `testing-regression` and `testing-end-to-end` — for parity checks.
- `reliability-rollback` and `devops-release` — rollback and release execution.
- `technical-documentation-documentation-maintenance` — for the migration record and handoff.

## External recommendations

None. Migration steps are defined by the official upgrade guides for the exact versions crossed; no optional external skill is required.

## Reference topics

- `references/inventory.md` — planned route, data, auth and deployment inventory templates.
- `references/pages-to-app-table.md` — planned API translation with behavioural notes.
- `references/version-change-register.md` — planned per-major change table with detection and rollback.
- `references/cutover-and-rollback.md` — planned batching, baseline and stop conditions.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for async Request API removal, caching API changes, `middleware` → `proxy`, Turbopack default, `next lint` removal, removed runtime config, image defaults, parallel route defaults and the migration checklist.
- `https://nextjs.org/docs/app/guides/upgrading/version-15` — page lastUpdated 2026-10-15. Used for async Request APIs with temporary sync access, fetch and Route Handler caching default changes, client router cache changes, `@next/font` removal and renamed config.
- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for the Cache Components model that a migration may adopt.
- `https://nextjs.org/docs/app/guides/self-hosting` — page lastUpdated 2026-12-03. Used for multi-instance and version-skew constraints during cutover.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/guides/upgrading` and every intermediate version guide between current and target.
- `https://nextjs.org/docs/app/guides/upgrading/codemods` for the codemod list and caveats.
- `https://nextjs.org/docs/pages/building-your-application/upgrading` for router migration guidance.
- `https://react.dev/blog` for the React upgrade guide.
- `https://nextjs.org/docs/app/guides/migrating-to-cache-components` if the target adopts Cache Components.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Async `params` and `cookies()`/`headers()` are the current App Router pattern.
- Server Components replace `useEffect` data fetching for initial render.
- Metadata exports replace hand-written `<title>`.
- `next/image` and `next/font` are the expected asset path.

Corrections: older guidance presented the async API as a single "Next.js 15+" fact; it is a multi-step change with a compatibility period and later removal. Middleware is not permanently named middleware. Caching defaults changed more than once. The legacy skill's App Router-only framing is wrong for migration, which must support Pages Router during coexistence. Codemods do not complete a migration.

## Open questions

- Should the plan define a maximum batch size for route moves, or leave it to risk?
- How should parity be measured for SEO and cache headers without a full crawl?
- Which rollback constraints are specific enough to document without duplicating `reliability-rollback`?
