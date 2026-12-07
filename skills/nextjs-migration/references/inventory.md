# Next.js migration inventory

## When to load this reference

Load at migration start, when estimating a batch, when a route's ownership is unclear, or when parity evidence is missing. The inventory is the migration's source of truth: if a route, data dependency, auth rule or deploy constraint is absent here, it will surface as a production surprise.

## 1. Version and toolchain record

Read the lockfile, not the manifest range.

| Field | Record | Why it matters |
|---|---|---|
| Next.js installed / target | Exact version and every major crossed | Selects guides, codemods and version gates |
| React / react-dom | Exact version and peer ranges | Next.js 15 requires React 19 |
| TypeScript | Version and `tsconfig` strictness | `next typegen` helpers and async prop types |
| Node.js | Local, CI and production | Next.js 16 requires 20.9+ |
| Package manager | Name, version, lockfile | Peer resolution and reproducible installs |
| Build tool | Turbopack or webpack; custom config | Turbopack is the default in 16 |
| Lint | `next lint`, ESLint or Biome; config format | `next lint` is removed in 16 |
| Hosting runtime | Node, edge, serverless or static export | Proxy cannot use edge in 16 |
| Custom server / Babel | Present or absent | Narrows codemod and upgrade paths |

Also record whether `app/`, `pages/` or both exist, and whether the project lives under `src/`.

## 2. Route inventory

Enumerate from the file tree and the build output; neither alone is complete.

```bash
# Route sources (adjust for src/)
find app pages -type f \( -name 'page.*' -o -name 'route.*' -o -name 'layout.*' \
  -o -name 'template.*' -o -name 'default.*' -o -name 'loading.*' \
  -o -name 'error.*' -o -name 'not-found.*' \) | sort

# Build manifests produced by next build
ls .next/routes-manifest.json .next/prerender-manifest.json 2>/dev/null
ls .next/server/app-paths-manifest.json 2>/dev/null
```

Manifest filenames and contents vary by version. Treat them as evidence to inspect, not a stable API.

| Route field | Example | Notes |
|---|---|---|
| Public URL | `/invoices/[id]` | Frozen contract; record trailing-slash and case rules |
| Router owner | Pages or App | One owner per URL during coexistence |
| Rendering | Static, ISR, dynamic, streamed | Capture from headers and build output |
| Data sources | REST, database, SDK, filesystem | Include auth context and tenant scope |
| Mutations | API route, Server Function, form action | Record validation and revalidation |
| Metadata | Title, description, canonical, OG, robots | Compare rendered `<head>` |
| Auth rule | Public, session, role, tenant | Enforcement point, not just UI |
| Cache policy | Fetch cache, revalidate, CDN | Record explicit and inherited values |
| Tests | Unit, integration, E2E, none | A route with no test is a migration risk |
| Owner / batch | Team and target batch | Required before the move starts |

Route count is not effort. Weight by data dependencies, auth, traffic, SEO value and missing tests.

## 3. Data-fetching inventory

For each route or shared data function, record the current mechanism and the intended target.

| Current | Record | Target decision |
|---|---|---|
| `getServerSideProps` | Request data used, redirects, status codes, cache headers | Async Server Component plus data-access layer; explicit no-store where required |
| `getStaticProps` | Revalidate interval, fallback, preview mode | Static render plus `revalidate` or cache tags |
| `getStaticPaths` | Path source, `fallback` mode, path volume | `generateStaticParams` plus `dynamicParams` |
| `getInitialProps` | Client and server branches, cancellation | Replace with server fetch or client query; do not copy blindly |
| API route | Methods, auth, validation, response envelope | Route Handler or Server Function |
| Client fetch | Cache, retries, race handling, auth header | Server fetch, client library or route handler |
| Direct database call | Connection scope, tenant filter, transaction | Data-access module with the same guarantees |

Also inventory every `fetch` cache option, `revalidate` value, `dynamic` export and `fetchCache` setting. Record which values are explicit and which rely on the installed major's default.

## 4. Shell, metadata and asset inventory

- `pages/_app`: providers, global CSS, layout wrappers, error handling, analytics.
- `pages/_document`: `<html>`/`<body>` attributes, fonts, scripts, lang and dir.
- `pages/_error`, `pages/404`, `pages/500`: status and copy.
- `next/head` usage: title templates, canonical, JSON-LD, verification tags.
- `next/router`: `push`, `replace`, `query`, `pathname`, `asPath`, events, `isReady`.
- `next/link`, `next/image`, `next/script`, `next/font` and legacy variants.
- `next.config`: rewrites, redirects, headers, i18n, basePath, images, experimental flags.
- `middleware.*` or `proxy.*`: matchers, rewrites, redirects, headers, runtime.
- Environment variables: server-only, `NEXT_PUBLIC_`, build-time and request-time reads.

## 5. Auth and session inventory

| Question | Evidence to collect |
|---|---|
| Cookie names and attributes | `Set-Cookie` on login, refresh and logout |
| Session format | Signed, encrypted, opaque ID or JWT; version field |
| Session store | Database, Redis, stateless; TTL and revocation |
| Protected paths | Route matcher in middleware/proxy and per-page checks |
| Role and tenant checks | Server enforcement point per mutation and read |
| Refresh and expiry | Behaviour on expiry, clock skew and concurrent refresh |
| Logout | Cookie clearing, store revocation, redirect |
| Cross-version compatibility | Can old code read a new session, and the reverse? |

Do not infer auth rules from hidden UI. Record the server check and the URL that reaches it.

## 6. Cache and rendering inventory

Capture for representative routes: static, ISR, dynamic, streamed and authenticated.

```bash
# Compare status and headers before and after a batch
curl -sSI https://example.test/invoices
curl -sS https://example.test/invoices | head -c 2000
```

Store status, `cache-control`, `x-nextjs-cache`, `etag`, `last-modified`, `set-cookie`, `content-type` and any CDN-specific header. Header names vary by version and host; record what the deployment actually emits.

For each cached surface, record tag names, revalidation triggers, tenant scope and whether a warm cache can hide a bug.

## 7. Deployment and rollback inventory

- Build command, output mode, Node version in CI and production.
- Environment variables per environment; which are build-time and which are runtime.
- Static asset host and cache headers; whether old asset hashes remain addressable.
- Database migration order and backward-compatibility window.
- Session and cookie compatibility across overlapping deployments.
- Feature flag system, if any, and who can flip it.
- Previous deployment retention and the exact command to restore it.
- Error, latency, cache-hit and business metrics with their normal ranges.
- Release freeze windows and approvers.

## 8. Baseline capture

Capture before the first dependency or router change, from the production build where possible.

| Baseline | Evidence |
|---|---|
| Route manifest | URL list with status and rendering mode |
| Headers | Status, cache, redirect and cookie headers for sample routes |
| Metadata | Title, description, canonical, robots and OG tags |
| HTML markers | A stable element per route that proves content rendered |
| Auth | Login, logout, expiry and forbidden responses |
| Tests | Command, pass/fail counts and known flakes |
| Performance | Field Web Vitals and a small lab sample |
| Build | Build time, warnings and route output |
| Operations | Error rate, latency and cache-hit rate |

A baseline that cannot be compared automatically is a checklist item, not a gate.

## 9. Inventory review checklist

- [ ] Exact current and target versions are recorded from the lockfile.
- [ ] Every route has an owner, router, rendering mode, auth rule and target batch.
- [ ] Every data-fetching function and mutation has a target decision.
- [ ] Shell, metadata, assets, middleware/proxy and config are accounted for.
- [ ] Session compatibility has an owner and an overlap plan.
- [ ] Cache defaults are recorded as explicit or inherited.
- [ ] Baseline evidence exists for every high-value route.
- [ ] Missing tests and unknown behaviour are written down, not assumed away.

## Sources

- Next.js, *Migrating from `pages` to `app`* (page last updated 2026-10-20; checked 2026-12-07): https://nextjs.org/docs/app/guides/migrating/app-router-migration
- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *How to upgrade to version 15* (page last updated 2026-10-15; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-15
- Next.js, *Self-hosting* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *Caching* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
