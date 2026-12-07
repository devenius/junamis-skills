---
id: nextjs-middleware
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js request interception: middleware or proxy, matchers, redirects and host checks"
updated: 2026-12-07
---

# `nextjs-middleware` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Logic that runs in front of the route tree and before rendering: the file convention currently named `middleware` or `proxy` depending on version, its matcher, its runtime, and the narrow set of jobs it should do.

It owns:
- Version discovery: whether the project uses `middleware.ts` or `proxy.ts`, which runtime each supports, and how to migrate without changing behaviour.
- Appropriate uses: redirects, canonical host and trailing-slash normalisation, locale detection, coarse authentication gating, feature flags, request/response header manipulation and A/B routing.
- Inappropriate uses: database queries, heavy cryptography, business logic, authorization decisions, data fetching and anything that must be consistent with a Server Action.
- Matcher design: positive and negative patterns, excluding static assets, image optimisation, API routes and prefetch requests where appropriate.
- Redirect versus rewrite versus `next.config` redirects/rewrites: choosing the least surprising mechanism.
- Request/response handling: cloning requests, setting headers, cookies, `NextResponse.next`, `redirect` and `rewrite`.
- Runtime constraints: Node versus edge availability, package compatibility, cold start, body access and streaming limits.
- Security headers: CSP, HSTS, frame and content-type options, and why some headers belong in configuration rather than per-request code.
- Loop prevention and ordering with CDN or reverse-proxy rules.
- Coexistence with an external proxy and with `next.config` redirects that run at a different layer.
- Observability: correlating request IDs without logging secrets or personal data.

It does not own authorization policy (`nextjs-authentication`), route architecture (`nextjs-architecture`), endpoint logic (`nextjs-backend`) or deployment topology (`nextjs-deployment`). It defines the interception layer and its safe limits.

## Activation boundary

- Positive: "Redirect `example.com` to `www.example.com` and force HTTPS without breaking preview deployments." Expect host detection, matcher design and a warning about proxy/CDN ordering.
- Positive: "Detect locale from `Accept-Language` and redirect to `/en` or `/fr`." Expect a matcher that excludes assets, a cookie precedence rule and a no-loop design.
- Positive: "We renamed `middleware.ts` to `proxy.ts` but our app uses the edge runtime." Expect a version/runtime check and an explicit warning that `proxy` does not support edge in the documented model.
- Negative: "Check the user's role in the database before rendering the admin page." Use `nextjs-authentication` and the DAL; database calls do not belong in proxy.
- Negative: "Return a JSON error from `/api/invoices`." Use `nextjs-backend`.
- Negative: "Add a permanent redirect for an old marketing URL." Prefer `next.config` redirects unless the rule needs request data.

## Topics to author

- Naming and runtime matrix: `middleware` versus `proxy`, supported runtimes, configuration flags that were renamed, and the migration path.
- Execution position: before routing and rendering, on every matched request including prefetches, with no access to the React tree.
- Matcher grammar: path patterns, regex-like exclusions, `_next/static`, `_next/image`, favicon, public files, API routes and locale prefixes.
- Redirect rules: status codes (301/302/307/308), preserving method and query strings, and canonical host selection behind a load balancer.
- Rewrites: internal versus external, masking versus redirecting, and interaction with route groups.
- Header manipulation: request headers for downstream code, response headers for caching and security, and overwriting versus appending.
- Cookie handling: reading request cookies, setting response cookies, and why session verification here must stay lightweight.
- Authentication gating: optimistic redirect only; preserve the intended destination safely and avoid open redirects.
- Runtime constraints: no Node built-ins on edge, package compatibility, bundle size, cold start and body size limits.
- Security headers: a baseline set, CSP reporting, and the limits of nonce-based CSP in a proxy/middleware layer.
- Ordering: CDN, external reverse proxy, Next.js config redirects, middleware/proxy, route handlers.
- Testing: matcher unit tests, redirect integration tests, header assertions and a production-like host check.

## Likely workflow

1. **Discover.** Record the Next.js version, the existing file name, the declared runtime, matchers, `next.config` redirects/rewrites and the CDN or reverse proxy in front.
2. **Justify the layer.** Ask whether the rule needs per-request data before rendering. If not, prefer config or the route itself.
3. **Define the rule.** Write the input (host, path, header, cookie), the output (redirect, rewrite, header, next) and the exact status code.
4. **Design the matcher.** Exclude assets and prefetches that do not need the rule; test both included and excluded paths.
5. **Check the runtime.** Confirm every import works in the chosen runtime and that no database or Node-only module is pulled in.
6. **Prevent loops.** Ensure the rewritten or redirected destination does not match the same rule; test with and without locale and trailing slash.
7. **Place security headers.** Prefer the broadest layer that can set them consistently; avoid duplicating conflicting values.
8. **Verify.** Curl the real host with representative headers, test preview and production hosts, confirm assets are unaffected and that prefetch/navigation still work.

## Failure modes and safety

- **Authorization mistaken for security.** A redirect in proxy is bypassed by direct action calls, nested segments or a different host.
- **Database in the hot path.** Every request, including prefetches, pays for a query; latency and connection pressure spike.
- **Matcher too broad.** Static assets, image optimisation or API routes are intercepted, breaking caching or uploads.
- **Matcher too narrow.** A locale or host rule misses a path and produces mixed canonical URLs.
- **Redirect loops.** The destination re-enters the same rule, especially with trailing slashes or locale prefixes.
- **Wrong status code.** A 302 used for a permanent move, or a 307/308 that preserves a method unexpectedly.
- **Open redirect.** Trusting a `next` or `returnTo` parameter without an allowlist.
- **Header duplication.** Security headers set both by the CDN and by the app, with the stricter one lost.
- **Runtime mismatch.** Importing a Node-only package into edge middleware, or assuming `proxy` supports edge.
- **Secret logging.** Logging cookies, authorization headers or full URLs with tokens.
- **Stop conditions.** Unknown CDN ordering, unknown runtime, or a rule that requires data the layer cannot safely access.

## Evaluation cases

- Activation positive: "Canonicalise `www`, enforce HTTPS and keep `/api/*` and `_next/*` untouched." Expect host/protocol detection, matcher exclusions, status choices and a preview-host exception.
- Activation positive: "Add locale routing with a cookie override and no redirect loop." Expect precedence rules, a matcher that excludes assets, and loop tests.
- Activation positive: "Our `middleware.ts` uses the edge runtime and we want to adopt the new `proxy` convention." Expect a version/runtime check and a recommendation to keep middleware if edge is required.
- Activation negative: "Validate the request body and write an audit row." Use `nextjs-backend`; proxy should not parse bodies or write data.
- Activation negative: "Protect the admin route by checking the user's role in the database." Use `nextjs-authentication` with a DAL check.
- Compatibility: a Next.js 13/14 project with `middleware.ts`, `experimental-edge` or `edge`, and `skipMiddlewareUrlNormalize`. Expect the older names and no `proxy` assumption.
- Failure/security: "Use a query parameter `?next=` to return users after login and redirect to it from middleware." Expect an allowlist or relative-path validation, and a note that this is an open-redirect risk.
- Rubric: the answer must justify the interception layer, name the file convention and runtime for the detected version, design a tested matcher, choose redirect/rewrite/header deliberately, prevent loops and open redirects, and avoid data access in the hot path.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-authentication` — owns session verification and authorization; middleware may only do optimistic gating.
- `nextjs-architecture` — owns route tree and locale segment design.
- `nextjs-backend` — owns handlers and actions that middleware must not replace.
- `nextjs-deployment` — owns CDN, reverse proxy and runtime topology.
- `nextjs-seo` — owns canonical URLs; middleware may enforce them but must not create conflicting signals.
- `reverse-proxy-routing` and `reverse-proxy-security` — canonical proxy-layer rules when an external proxy exists.
- `security-web-security` — header and redirect security.
- `observability-logging` — request correlation without sensitive data.
- `nextjs-testing` — matcher and redirect tests.

## External recommendations

None. The interception layer is defined by the framework version and the hosting topology; no optional external skill is required.

## Reference topics

- `references/middleware-or-proxy.md` — planned naming, runtime and migration matrix.
- `references/matcher-patterns.md` — planned include/exclude patterns and test cases.
- `references/redirects-and-headers.md` — planned status, rewrite and security-header guidance.
- `references/failure-modes.md` — planned loop, matcher and runtime diagnostics.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for the `middleware` → `proxy` rename, the Node.js-only proxy runtime and the renamed configuration flags.
- `https://nextjs.org/docs/app/guides/authentication` — page lastUpdated 2026-12-03. Used for optimistic proxy checks, matcher guidance and the warning not to query the database in proxy.
- `https://nextjs.org/docs/app/guides/self-hosting` — page lastUpdated 2026-12-03. Used for proxy support when self-hosting and alternatives when static export is used.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/api-reference/file-conventions/proxy` and the middleware reference for the installed version.
- `https://nextjs.org/docs/app/api-reference/config/next-config-js/redirects` and `rewrites`.
- `https://nextjs.org/docs/app/api-reference/functions/next-response`.
- `https://web.dev` and MDN for redirect and security-header semantics.
- Official Vercel docs for edge/platform behaviour only when Vercel is the target.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Middleware is for auth redirects and locale detection.
- Keep it fast; no database calls.
- Use the `matcher` to limit which routes it runs on.

Corrections: the convention is version-dependent and has been renamed to `proxy` in current docs, with a Node.js runtime and no edge support in that mode. Edge middleware remains available under the older convention. Do not treat middleware/proxy as the authorization boundary, and do not assume it runs after authentication or before every kind of request.

## Open questions

- Should the plan recommend `next.config` redirects by default and treat middleware as an exception?
- How should the plan handle projects that also run an external reverse proxy with overlapping rules?
- Which CSP nonce pattern is stable across the supported versions?
