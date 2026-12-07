---
name: nextjs-middleware
description: "Use when Next.js request interception is the question: choosing between middleware and the Next.js 16 proxy convention, matching the Node-only proxy runtime, designing matchers that exclude assets and prefetches, configuring redirects, rewrites, host and trailing-slash normalisation, setting request or response headers, or preventing loops and open redirects. Covers Next.js 13–16 naming and runtime differences and the safe limits of the interception layer."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js middleware and proxy

## Purpose and activation

Own the code that runs in front of the route tree: the file convention named `middleware` or `proxy` depending on the Next.js version, its matcher, its runtime, and the narrow jobs it should do. This layer is a network boundary for redirects, rewrites and headers. It is not a data layer, an authorization system or a place for business logic.

The outcome is a justified interception rule, the correct file convention and runtime for the installed version, a tested matcher, a deliberate redirect/rewrite/header choice, loop and open-redirect protection, and no data access in the hot path.

Activate when:

- canonicalising a host, forcing HTTPS, or normalising trailing slashes;
- adding locale detection or an A/B route before rendering;
- setting security, cache or correlation headers on requests or responses;
- migrating `middleware.ts` to `proxy.ts`, or deciding whether edge is required;
- a matcher currently intercepts static assets, image optimisation, API routes or prefetches;
- a redirect loops, loses a query string or changes a method unexpectedly;
- a post-login `next` parameter needs safe handling in the interception layer.

## When not to use

- **Session verification, roles, tenant membership or mutation authorization.** Use `nextjs-authentication` and the DAL. Proxy may only perform an optimistic redirect.
- **Parsing a body, validating a payload, writing a database row or returning domain JSON.** Use `nextjs-backend` and the route or Server Function.
- **Route tree, layouts, route groups or locale segment design.** Use `nextjs-architecture`.
- **CDN, reverse-proxy topology, container or platform configuration.** Use `nextjs-deployment` and the provider's primary docs.
- **Canonical URLs, metadata, sitemap or robots policy.** Use `nextjs-seo`; middleware may enforce a canonical host but must not create conflicting signals.
- **An external Nginx, Envoy or cloud proxy with overlapping rules.** Use `reverse-proxy-routing` (planned) and `reverse-proxy-security` (planned).
- **A permanent marketing redirect that needs no request data.** Prefer `next.config` redirects.
- **CSP policy design beyond header placement or a nonce.** Use `security-web-security` (planned) and `security`.

Do not load this skill for a pure page redirect inside a Server Component, a form action or a data-fetching problem.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Next.js version | `node -p "require('next/package.json').version"`, lockfile, `next.config.*`; do not assume 16. |
| Convention and runtime | `middleware.ts` or `proxy.ts`, exported function name, `runtime`/`experimental-edge` config, deployment target. |
| Matcher | The exact `config.matcher`, including negative lookaheads and `has`/`missing` objects. |
| Config rules | `redirects`, `rewrites` (`beforeFiles`/`afterFiles`/`fallback`) and `headers` in `next.config.*`. |
| In front of Next.js | CDN, load balancer, WAF or reverse proxy; which layer rewrites hosts and forwards `X-Forwarded-*`. |
| Hosts and protocols | Production, preview, staging, apex/www, HTTP/HTTPS and any tenant subdomains. |
| Request data used | Host, path, query, cookies, `Accept-Language`, `Sec-Fetch-*`, authorization headers. |
| Tests | Existing matcher tests, redirect assertions, preview-host checks and a production-like curl recipe. |

### Version and runtime matrix

| Next.js | File convention | Runtime | Notes |
|---|---|---|---|
| 16 | `proxy.ts` / `proxy.js` | Node.js only; not configurable | `middleware` deprecated; setting `runtime` in proxy throws. Edge requires keeping `middleware`. |
| 15 | `middleware.ts` | Edge by default; Node.js opt-in (experimental 15.2, stable 15.5) | Verify the exact minor and config key. |
| 13–14 | `middleware.ts` | Edge (`experimental-edge` or `edge`) | No `proxy` convention; flags such as `skipMiddlewareUrlNormalize`. |
| Static export | none | No proxy support | Use hosting-layer rules or client routing. |

In Next.js 16 the codemod renames the file and function (`middleware` → `proxy`) and the related flags (`skipMiddlewareUrlNormalize` → `skipProxyUrlNormalize`). Do not rename an edge-dependent middleware blindly: keep `middleware` when edge is a hard requirement, and record that decision.

## Workflow

1. **Discover and justify.** Complete the table. Ask whether the rule needs per-request data before rendering. If it does not, use `next.config` or the route itself.
2. **Choose the layer.** Use `next.config` for static path/header rules, proxy for host/locale/cookie/header conditions, a Route Handler for bodies and data, and the DAL for authorization.
3. **Write the rule.** Name the input (host, path, header, cookie), the output (redirect, rewrite, header, next) and the exact status code. Decide precedence with `next.config` rules and the CDN.
4. **Design the matcher.** Exclude `_next/static`, `_next/image`, the favicon, public files, API routes and prefetches where appropriate. Use `has`/`missing` for request-shape conditions. Use `references/matcher-patterns.md`.
5. **Check the runtime.** Confirm every import works in the selected runtime, no Node-only or database module is pulled in, and the bundle stays small. In Next.js 16, `proxy` is Node-only but still not a place for queries.
6. **Choose redirect or rewrite.** Use a redirect when the URL must change; use a rewrite when the URL must stay stable while another route serves it. Select 307/308 when method preservation matters, 301/302 only with a documented reason.
7. **Prevent loops and open redirects.** Ensure the destination does not re-enter the same rule after locale/trailing-slash normalisation. Validate any `next`/`returnTo` value against a relative path or allowlist.
8. **Place headers.** Prefer `next.config` for static security headers; use proxy when the value depends on the request or must be paired with a nonce. Avoid duplicating a header with the CDN. Use `references/redirects-and-headers.md`.
9. **Verify.** Curl production and preview hosts with representative headers, assert status/location/headers, prove assets and prefetches are unaffected, and test the excluded and included paths.

### Mechanism choice

| Mechanism | Use when | Avoid when |
|---|---|---|
| `next.config` `headers` | The same header applies to a known path set | The value depends on a cookie, host or per-request nonce |
| `next.config` `redirects` | The rule is known ahead of time and needs no request data | The rule needs a session, locale negotiation or a large dynamic map |
| `next.config` `rewrites` | You need to mask a destination or adopt a legacy site | The destination needs authorization or a body |
| Proxy `NextResponse.redirect` | A per-request condition decides the destination | The destination is a protected action or a database decision |
| Proxy `NextResponse.rewrite` | A per-request condition selects content while keeping the URL | The rewrite would bypass a route's own checks |
| Proxy request/response headers | Downstream code needs a trusted request id or a response needs a per-request header | The header contains a secret, a token or a full URL with credentials |
| Route Handler / Server Function | The work needs a body, a database, a long-running call or authorization | The work is a cheap redirect or header |

## Matchers and headers

**Matchers.** With no `matcher`, proxy runs on every request, including `_next/static`, `_next/image` and `public/` assets. A broad matcher can block CSS, JavaScript or images. A narrow matcher can miss a locale or host variant and produce mixed canonical URLs. Prefer a negative lookahead for assets plus `has`/`missing` for prefetch and request-shape conditions. Matcher values must be statically analysable constants.

**Prefetches.** Proxy runs on prefetched routes. Exclude `next-router-prefetch` and `purpose: prefetch` when the rule is expensive or would redirect a prefetch that the user did not request. Never put a database lookup on this path.

**`_next/data`.** Even when a negative matcher excludes `_next/data`, Next.js may still invoke proxy for those routes to avoid an accidental unprotected data route. Verify behaviour in the installed version rather than assuming the exclusion is absolute.

**Redirect status.** `next.config` uses `permanent: true` → `308` and `false` → `307`; proxy can return any status. `301`/`302` may be rewritten to `GET` by clients, while `307`/`308` preserve the method. Use a permanent status only for a move you will not reverse.

**Host and protocol.** Behind a load balancer, inspect the forwarded host/protocol only if the proxy is trusted to set them. A preview deployment must not be forced to the production host. Canonicalise `www` in one direction and test both directions for loops.

**Headers.** `NextResponse.next({ request: { headers } })` forwards headers upstream; `NextResponse.next({ headers })` sends them to the client and can override framework expectations such as the Server Action content type. Build an allowlisted header set instead of copying every incoming header. Set response security headers consistently at one layer; a duplicate with a weaker value is a regression.

**CSP.** A nonce must be generated per request and the page must be dynamically rendered; nonce-based CSP is incompatible with fully static output and, per current docs, with PPR. Prefer `next.config` for a static CSP, and use proxy only when a nonce or per-request value is genuinely required.

## Correctness, security and performance

- **Correctness.** A redirect must preserve the intended path and query, and must not drop a locale or trailing slash. A rewrite must preserve the method and the RSC headers; custom `fetch` rewrites are easy to get wrong.
- **Security.** Proxy is not an authorization boundary. A direct Server Function call, a nested segment or a different host can bypass a redirect. An open redirect is a security defect, not a convenience. Never log cookies, authorization headers or full URLs containing tokens.
- **Performance.** Every matched request, including prefetches, pays the cost. Keep the function small, avoid network calls and avoid importing a large library. A cold start or a database query here affects the whole site.
- **Operability.** Record the effective ordering: `next.config` headers, `next.config` redirects, proxy, `beforeFiles`, filesystem, `afterFiles`, dynamic routes, `fallback`. A CDN rule in front can change all of it.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Authorization mistaken for security | Move the real check into the DAL and every mutation; keep only an optimistic redirect here. |
| Database in the hot path | Remove the query; resolve identity and permission at the data layer. |
| Matcher too broad | Exclude `_next/static`, `_next/image`, favicon, public files, API routes and prefetches as appropriate; assert the matcher. |
| Matcher too narrow | Add the missing host/locale/trailing-slash variants; test both included and excluded paths. |
| Redirect loop | Compare the destination with the source after normalisation; add an allowlist or a one-way condition; test with and without a locale. |
| Wrong status | Use 307/308 when the method must survive; reserve permanent status for a stable move. |
| Open redirect | Accept only a relative path or an allowlisted origin; reject `//`, schemes, backslashes and encoded variants. |
| Header duplication | Choose one owning layer, remove the weaker duplicate and assert the final response header. |
| Runtime mismatch | Keep `middleware` for edge, or remove the edge assumption; in Next.js 16 `proxy` cannot be configured to edge. |
| Secret logging | Redact cookies and authorization headers; log a request id and route, not the full URL with a token. |
| Rewrite breaks RSC | Prefer `NextResponse.rewrite`; verify the RSC request still receives the expected headers. |
| Unknown CDN ordering | Document the effective order and test against the real host; do not guess. |

## Verification and completion criteria

Use the project's commands. Record **passed**, **failed** and **not run**.

```bash
pnpm build
pnpm start          # or the project's production preview command
curl -sSI -H 'Host: example.com' http://127.0.0.1:3000/
```

Add evidence:

- matcher unit tests (for example the experimental `next/experimental/testing/server` helpers) for included and excluded paths;
- assertions for status, `Location`, `Set-Cookie` and each security header on production and preview hosts;
- a request for `_next/static`, `_next/image`, the favicon and a public asset proving they are unaffected;
- a prefetch request and a client-side navigation proving the rule does not break them;
- loop tests with and without locale and trailing slash;
- an open-redirect test for the post-login destination;
- a production-like check of the CDN/reverse-proxy ordering where accessible.

Complete when the file convention and runtime match the installed version, the rule is justified against config and route alternatives, the matcher is tested both ways, the status/rewrite/header choice is explicit, loops and open redirects are covered, and no data access or authorization decision lives in the interception layer.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-authentication` — session verification and authorization; proxy may only do optimistic gating.
- `nextjs-architecture` — route tree, locale segments and route groups.
- `nextjs-backend` — handlers and Server Functions that proxy must not replace.
- `nextjs-deployment` — CDN, reverse proxy, runtime and platform topology.
- `nextjs-seo` — canonical URLs and metadata; avoid conflicting signals.
- `nextjs-testing` — matcher, redirect and header tests.
- `security` — header, redirect and logging security.
- `reverse-proxy-routing` (planned) and `reverse-proxy-security` (planned) — external proxy-layer rules.
- `observability-logging` (planned) — request correlation without sensitive data.
- `security-web-security` (planned) — CSP and header depth.

## External recommendations

None. The interception layer is defined by the framework version and the hosting topology; no optional external skill is required. Use the Next.js primary docs and the provider's hosting documentation, and fall back to this skill plus `nextjs-deployment` when a platform-specific behaviour is unclear.

## Sources

- Next.js, "proxy.js" (file convention, matcher, runtime, execution order, migration), last updated 2026-12-01. https://nextjs.org/docs/app/api-reference/file-conventions/proxy — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (`middleware` → `proxy`, Node-only runtime, renamed flags), last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js, "redirects", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/redirects — accessed 2026-12-07.
- Next.js, "rewrites", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites — accessed 2026-12-07.
- Next.js, "headers", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/headers — accessed 2026-12-07.
- Next.js, "NextResponse", last updated 2025-12-04. https://nextjs.org/docs/app/api-reference/functions/next-response — accessed 2026-12-07.
- Next.js, "How to handle redirects in Next.js", last updated 2026-11-23. https://nextjs.org/docs/app/guides/redirecting — accessed 2026-12-07.
- Next.js, "How to set a Content Security Policy (CSP)", last updated 2026-11-16. https://nextjs.org/docs/app/guides/content-security-policy — accessed 2026-12-07.
- Next.js, "How to implement authentication in Next.js" (optimistic checks), last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- OWASP, "Unvalidated Redirects and Forwards Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html — accessed 2026-12-07.
- MDN, "Redirections in HTTP" and "Set-Cookie", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Middleware or proxy](references/middleware-or-proxy.md) | Choosing the file convention and runtime for the installed version, migrating, or reconciling renamed flags and codemods |
| [Matcher patterns](references/matcher-patterns.md) | Designing include/exclude rules, filtering prefetches, or writing matcher tests for assets and API paths |
| [Redirects and headers](references/redirects-and-headers.md) | Choosing redirect versus rewrite, status codes, host/protocol handling, header placement or a nonce-based CSP |
| [Failure modes](references/failure-modes.md) | A loop, open redirect, over-broad matcher, runtime error, duplicated header or RSC/rewrite regression needs diagnosis |
| [Sources](references/sources.md) | Checking which Next.js, OWASP or MDN page and version supports an interception claim |
