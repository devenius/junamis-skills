---
name: nextjs-migration
description: "Plan and execute Next.js router and major-version migrations: inventory a Pages Router or version-coupled app, translate data fetching, metadata and routing to the App Router, run and review codemods, register behaviour changes, stage cutover and keep a rollback path. Use for Pages-to-App moves and multi-major upgrades, not greenfield route design or deployment execution."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js migration

A Next.js migration changes the framework under a working product. URLs, rendering modes, caching, sessions and deploys can all shift without a compile error. Inventory first, register every crossed-major change, move in reversible batches, and prove parity against a captured baseline.

## Purpose and activation

Activate when the task is to:

- move a Pages Router app to the App Router, in full or route by route while both routers coexist;
- upgrade across one or more Next.js majors, including the React version coupled to them;
- repair a migration that changed rendering, caching, redirects, cookies or edge behaviour;
- decide between an in-place incremental move, a parallel app and a rewrite;
- run official codemods and review what they could not safely change;
- define cutover, rollback and stop conditions for a framework migration.

Outcome: an inventory, a justified strategy, a per-major change register, a baseline, risk-ordered batches, reviewed codemod output, per-batch parity evidence, and a rollback plan with explicit stop conditions.

## When not to use

- Designing the route tree, layouts or module boundaries for a new app: use `nextjs-architecture`; migration owns the path to the target, not the target design.
- Refactoring a module for readability without changing framework or router: use `software-engineering-refactoring`.
- Moving hosting, regions or a deployment platform: use `nextjs-deployment` and `devops-deployment`; a platform move is not a framework migration.
- Executing the rollback procedure or incident response: use `reliability-rollback` and `devops-release`; migration defines the trigger and compatibility window.
- Building the parity suite itself: use `nextjs-testing`; migration selects the cases and consumes the evidence.
- The installed and target versions are unknown: establish them first; an unpinned upgrade cannot be planned.

## Project discovery

Record before proposing steps:

1. **Versions.** Installed `next`, `react`, `react-dom`, TypeScript, Node.js, ESLint config and package manager. Read the lockfile, not the manifest range. List every major between current and target.
2. **Router shape.** Pages-only, App-only or both; route count by segment; dynamic and catch-all routes; parallel routes and intercepting routes; route groups.
3. **Data and mutations.** `getServerSideProps`, `getStaticProps`, `getStaticPaths`, `getInitialProps`, API routes, Server Functions, Route Handlers, direct database calls and third-party SDKs.
4. **Cross-cutting infrastructure.** `_app`, `_document`, `_error`, `404`, middleware or proxy, `next.config`, rewrites, redirects, headers, i18n, image and font configuration.
5. **Identity and sessions.** Cookie names, attributes, signing or encryption, session store, refresh flow, protected route enforcement and logout.
6. **Rendering and caching.** Which routes are static, dynamic, ISR or streamed; fetch cache options; `revalidate` values; CDN and reverse-proxy cache rules.
7. **Build and deploy.** Build command, output mode, hosting runtime, Node or edge, custom webpack or Babel, environment variables and asset hosting.
8. **Evidence.** Existing tests, route manifest, analytics, error rates, Core Web Vitals, response headers and known flaky areas.
9. **Constraints.** Frozen URLs, SEO commitments, release windows, traffic peaks, compliance review and team capacity.

If the app uses a custom server, custom Babel pipeline or a Next.js version older than the codemod's supported range, discovery expands: plan intermediate upgrades and do not assume the latest codemod handles the jump.

## Workflow

1. **Read the guides for every crossed major.** Use the official upgrade guide for each version, plus the codemod and router-migration guides. Build the change register before editing. A blog post is a lead, not a source of record.
2. **Choose and justify the strategy.** Use the table below; write the rejected options and why. Prefer the smallest reversible move that preserves URLs and revenue paths.
3. **Capture the baseline.** Save build output, route manifest, status codes, key headers, metadata, cache behaviour for representative routes, test results, Web Vitals and error rate. Baseline before the first dependency bump.
4. **Migrate shared infrastructure first.** Root layout, providers, global styles, fonts, auth, data access, error and not-found boundaries, test harness and deploy configuration. Routes moved before infrastructure create duplicate shells.
5. **Move routes in risk order.** Lowest-risk leaf routes, then shared components and data access, then high-traffic, authenticated and revenue-critical routes. Keep batches small enough to review and revert.
6. **Run codemods with review.** Use `--dry` or `--print`, inspect the diff, resolve unsafe casts and unresolved markers, and run type check and build after each transform. Codemods rename and rewire; they do not redesign data flow.
7. **Verify each batch against the baseline.** Compare URL, status, redirect chain, metadata, cache headers, auth outcome and rendered content. Add a browser journey for every moved high-value route.
8. **Cut over with a rollback path.** Keep the previous deployment runnable, watch errors and cache hit rate, and document the stop condition before traffic moves.
9. **Close out.** Delete dead Pages Router code and compatibility shims, update documentation, record remaining differences and assign owners.

### Strategy selection

| Strategy | Choose when | Main risk |
|---|---|---|
| In-place incremental | App Router can coexist, routes are separable, team can ship small batches | Two routers and duplicated infrastructure for a long period |
| Parallel app | Target needs a different shell or data model, or the existing tree is too coupled | Double maintenance and traffic routing complexity |
| Rewrite | Route count is small, behaviour is poorly understood, or the current implementation is disposable | Losing undocumented behaviour and SEO parity |

Coexistence rules: one router owns each URL; shared components must work under both routers (use `next/compat/router` where needed); global CSS is not imported twice; auth and redirects have one authority; ownership and deletion date are recorded per route. Navigation between routers is a hard navigation, and `next/link` does not prefetch across them.

### Version gates

Every row names the minimum version, the discovery step and the fallback. Verify the installed version before using an API; never present a Next.js 16 behaviour as available in 13, 14 or 15.

| Change | Minimum version | Discovery | Fallback |
|---|---|---|---|
| Async Request APIs (`cookies`, `headers`, `draftMode`, `params`, `searchParams`) | 15 async with temporary sync access; 16 removes sync | Grep for unawaited calls and synchronous prop access; run `next typegen` and read generated `PageProps`/`LayoutProps`/`RouteContext` | On 15, use the codemod and `UnsafeUnwrapped*` casts only as a dated stopgap; on 16 there is no synchronous fallback |
| `middleware` renamed `proxy` | 16 | Find `middleware.*`, its named export, runtime config and `skipMiddlewareUrlNormalize` | If edge runtime is required, keep `middleware`; `proxy` is Node.js-only. Otherwise apply `middleware-to-proxy` and review rewrites |
| Caching API signatures (`revalidateTag` profile, `updateTag`, `refresh`, stable `cacheLife`/`cacheTag`) | 16 | Find one-argument `revalidateTag`, `unstable_` aliases and mutation cache calls | On 15 keep the old signature; on 16 add a cacheLife profile or use `updateTag` in a Server Function |
| `cacheComponents` replaces PPR, `dynamicIO`, `useCache` | 16; not a rename-only change | Read `next.config` experimental flags and uncached data access | Keep the previous flags while routes are fixed; adopt route by route and expect build-time uncached-data errors |
| Turbopack default for `dev` and `build` | 16 | Find custom `webpack` config or plugins that inject one | Use `next build --webpack`, or migrate the config; a custom webpack config makes the default build fail |
| `next lint` removed | 16 | Read lint scripts and ESLint config; `next build` no longer lints | Run ESLint or Biome directly; on 15 keep `next lint` until the upgrade |
| `serverRuntimeConfig` / `publicRuntimeConfig` removed | 16 | Find `next/config`, `getConfig()` and runtime config keys | Read `process.env` on the server, `NEXT_PUBLIC_` on the client, and `connection()` before request-time reads |
| Image defaults change | 16 | Find `next/legacy/image`, `images.domains`, query-string local sources, custom `quality`, private IPs and redirects | Configure `localPatterns.search`, `qualities`, `minimumCacheTTL`, `remotePatterns` and `maximumRedirects` explicitly |
| Parallel-route slots require `default.js` | 16 | List `@slot` folders without a `default` file | Add `default.js` returning `null` or calling `notFound()` |
| `fetch` and Route Handler `GET` no longer cached by default; client router cache changed | 15 | Read fetch options, route segment config and navigation freshness complaints | Opt in with `cache: 'force-cache'`, `dynamic = 'force-static'` or `staleTimes`; document each choice |
| React 19 and `useActionState` | 15 (React 19 minimum); React Compiler stable but opt-in in 16 | Check `react`, `react-dom`, `@types/react` and peer ranges | Upgrade React with its codemod, replace `useFormState` deliberately, and repair peer conflicts instead of forcing installs |

### Codemod review

Official codemods cover mechanical changes: async request APIs, `middleware-to-proxy`, `next-lint-to-eslint-cli`, `remove-unstable-prefix`, `experimental-edge` runtime values, `next/og` imports and viewport exports. They do not decide cache policy, redesign a data layer, preserve edge behaviour or validate authorization. Reject a codemod result that suppresses a type error, leaves a `TODO`, changes a public URL, or moves request-scoped logic into a Client Component.

## Correctness, security and operations

**Correctness.** Parity means the same URL returns the same status, content, metadata and freshness for the same inputs. Capture rendering mode explicitly: a route that silently changes from static to dynamic is a cost and freshness regression even when the HTML looks right. Check redirect chains, trailing slashes, 404 and 410 behaviour, canonical tags, sitemap and robots output.

**Security.** Cookie and session formats are the highest-risk coupling. Old and new deployments may overlap during a rolling cutover; a new cookie that the old code cannot read logs users out, and a lax verifier can accept a forged session. Keep authentication enforcement server-side in both routers, verify proxy/middleware coverage for every protected path, and check open redirects introduced by compatibility rewrites. Never put secrets in `NEXT_PUBLIC_` while replacing runtime config.

**Performance.** Baseline real routes before and after. Next.js 16 no longer reports `size` or `First Load JS` in build output; use field and lab measurement instead of a removed metric. Image default changes can alter cache lifetime, srcset widths, allowed qualities and redirect limits. Turbopack may change build time and chunking without changing correctness. Do not claim an improvement without a before/after measurement.

**Accessibility.** Router moves often replace the document shell. Preserve landmarks, heading order, skip links, focus after navigation and route-change announcements. Next.js 16 no longer overrides a global `scroll-behavior: smooth` during navigation; add `data-scroll-behavior="smooth"` only if the old behaviour was intentional, and re-test reduced-motion paths.

**Operations.** Sequence schema, session and code changes so every intermediate state is readable by both deployed versions. Keep the old build runnable and the old assets addressable. Record who owns each batch, what remains on the Pages Router, and the exact condition that stops the rollout.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Big-bang rewrite with no baseline | Stop; capture baseline from the current production deployment, then re-plan small reversible batches |
| URL drift after a route move | Restore the URL with a redirect or rewrite, update canonical, sitemap and internal links, then add a parity test |
| Route silently became dynamic or static | Compare response headers and build output; make rendering intent explicit with cache and segment config |
| Cache regression after upgrade | Identify the version's default, then opt in per route; do not apply a blanket `force-cache` |
| Synchronous `params`, `cookies()` or `headers()` left behind | Apply the async codemod, await the access, run `next typegen`, and remove unsafe casts before the compatibility period ends |
| `middleware` renamed to `proxy` while edge is required | Revert to `middleware`, confirm runtime support, and document that the rename is conditional |
| Auth cookie change shipped with the code | Add a compatibility window or dual-read verifier, force re-login if necessary, and test old and new sessions against both deployments |
| Codemod output trusted blindly | Review every diff, resolve markers and casts, run type check and build, and revert transforms that change behaviour |
| Failing tests deleted to make the upgrade green | Restore the test, update it to the intended new behaviour, and record any intentionally changed contract |
| Peer dependency conflict hidden with force flags | Resolve React, types, ESLint and framework ranges in order; a forced install defers the failure |
| Schema or session deployed before compatible code | Roll forward with a compatible migration or roll back the deploy; never leave the old code reading an unknown format |
| Stop condition absent | Do not start cutover until baseline, rollback path, owner and abort trigger are written |

## Verification and completion criteria

Use the project's scripts and record exact output:

- Build and type check: the real `build`, `typecheck` and lint commands on the target version.
- Route parity: compare status, key headers, metadata, canonical and body markers for a representative sample and every moved high-value route.
- Rendering and cache parity: response headers, revalidation behaviour and cold/warm requests for static, ISR and dynamic routes.
- Auth: old session, new session, expired session, wrong tenant and unauthenticated access against both deployments during overlap.
- Browser journeys: sign-in, navigation, one mutation and one error path per batch, run against the production build.
- Rollback rehearsal: deploy the previous build against current data and confirm the documented path works.

Complete when:

- every crossed major has a change-register row with detection and fallback;
- the route inventory accounts for data fetching, metadata, API routes, middleware/proxy and tests;
- the strategy and coexistence rules are written, with one owner per URL;
- infrastructure moved before routes, and codemod output was reviewed rather than trusted;
- each batch has parity evidence and a rollback path;
- session, schema and deploy ordering have a compatibility window;
- remaining Pages Router routes, differences and owners are documented;
- unrun checks and unknown behaviour are reported as gaps.

## Related first-party skills

- `nextjs` — family context and version discovery; load first when the target is unclear.
- `nextjs-architecture` — target route tree, layouts and module boundaries.
- `nextjs-rendering` — static, dynamic, streaming and hydration semantics that migrations change.
- `nextjs-caching` — cache layers, tags and invalidation affected by upgrades.
- `nextjs-authentication` — session format, cookie compatibility and authorization during cutover.
- `nextjs-deployment` — runtime, hosting, release mechanics and version skew.
- `nextjs-testing` — the parity suite that proves each batch.
- `software-engineering-refactoring` — characterization tests and safe incremental restructuring.
- `software-engineering-dependency-management` — peer ranges, lockfiles and upgrade order.
- `project-discovery-compatibility` — legacy version and constraint discovery.
- `reliability-rollback` and `devops-release` — rollback execution and release control.
- `testing-regression` (planned), `testing-end-to-end` (planned) — parity technique; use `nextjs-testing` meanwhile.
- `technical-documentation-documentation-maintenance` — migration record and handoff.
- `security` — session, secret and authorization review when the migration touches trust boundaries.

## External recommendations

None for this capability. The `nextjs` family records an optional `vercel-react` recommendation; this skill neither requires nor bundles it, and claims no separate catalog recommendation. First-party fallback: this skill, its references and the official Next.js and React upgrade guides.

## Sources

- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *How to upgrade to version 15* (page last updated 2026-10-15; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-15
- Next.js, *Codemods* (page last updated 2026-10-02; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/codemods
- Next.js, *Migrating from `pages` to `app`* (page last updated 2026-10-20; checked 2026-12-07): https://nextjs.org/docs/app/guides/migrating/app-router-migration
- Next.js, *Caching* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
- Next.js, *Self-hosting* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- React, *React 19 Upgrade Guide* (published 2024-04-25; checked 2026-12-07): https://react.dev/blog/2024/04/25/react-19-upgrade-guide

## Reference map

| File | Load when |
|---|---|
| [Inventory](references/inventory.md) | Starting a migration, scoping a batch, or checking route, data, auth, cache and deployment coverage |
| [Pages-to-App translation](references/pages-to-app-table.md) | Moving a route, data-fetching function, navigation hook or API endpoint |
| [Version change register](references/version-change-register.md) | Upgrading a major or diagnosing a version-coupled behaviour change |
| [Cutover and rollback](references/cutover-and-rollback.md) | Batching, session compatibility, stop conditions and rollback drills |
| [Sources](references/sources.md) | Checking a version gate, date or the official page behind a migration rule |
