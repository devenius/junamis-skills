# Middleware and proxy failure modes

## When to load this reference

Load when a proxy/middleware rule is already in place and misbehaving: a redirect loop, a missing redirect, an intercepted asset, a runtime error after the `proxy` rename, a duplicated security header, a broken RSC navigation or a suspicious `next` parameter. Use it for diagnosis and recovery, not for initial design.

## Triage order

1. **Identify the layer that answered.** CDN, load balancer, Next.js proxy, `next.config`, the route or the browser cache can each produce the symptom. Check response headers and the `Server`/`x-vercel-*`/CDN markers before editing code.
2. **Reproduce with the real host and protocol.** `curl -sSI -H 'Host: example.com'` against a production-like server, then against the preview host.
3. **Confirm the matcher ran.** Add a temporary response header or log in a test environment; do not infer from the outcome alone.
4. **Reduce to one rule.** Disable other redirects/rewrites and the CDN rule, then re-enable one at a time.
5. **Compare with the baseline.** Status, `Location`, `Set-Cookie`, security headers and the rendered route.

## Failure table

| Symptom | Likely cause | Recovery |
|---|---|---|
| Browser reports `ERR_TOO_MANY_REDIRECTS` | Destination still matches the source after normalisation, or HTTP/HTTPS alternates | Compare source and destination after lowercasing host, stripping/defaulting the port, adding/removing trailing slash and applying the locale prefix; add a one-way condition |
| Redirect works locally, loops in production | TLS terminates at the CDN; the app sees HTTP and redirects to HTTPS again | Force HTTPS at the TLS terminator, or trust the forwarded protocol only when the edge overwrites it |
| `/dashboard` redirects, direct action still mutates | Proxy is treated as the gate; a Server Function is a POST to its route | Keep the optimistic redirect; add the session and ownership check inside the action and DAL |
| CSS, JS or images fail | No matcher, or the matcher includes `_next/static`/`_next/image` | Exclude the asset paths; verify with a direct asset request |
| API upload or webhook breaks | Broad matcher intercepts `/api/*` or reads a body it cannot parse | Exclude the API path from the page rule or write an API-specific rule; parse bodies in a Route Handler |
| Prefetch is slow or redirects unexpectedly | Proxy runs on prefetches | Exclude `next-router-prefetch`/`purpose: prefetch` where the rule is expensive or irrelevant, then verify navigation |
| `proxy` throws a runtime/config error | `runtime` config set, an edge-only API used, or a Node-only import pulled into `middleware` | Remove the runtime config from `proxy`; choose `middleware` for edge or a Node-compatible import path |
| Renamed file does nothing | File at the wrong level, wrong export name, or duplicate `middleware`/`proxy` file | Place it next to `app/`/`pages/` (or under `src/`), export `proxy`/`middleware` correctly, remove the duplicate |
| Header appears twice or the weaker value wins | CDN and app both set it, or `next.config` later entries override earlier ones | Choose one owner; remove the duplicate; assert the final response |
| Server Action fails after a header change | `NextResponse.next({ headers })` overrode `Content-Type` or another framework header | Forward request headers with `{ request: { headers } }`; set only explicit response headers |
| RSC navigation breaks after a rewrite | A hand-written `fetch` rewrite dropped Flight headers | Use `NextResponse.rewrite`; avoid custom fetch unless the headers are forwarded |
| `next=https://evil.example` redirects off-site | Return URL trusted without validation | Accept only a single-leading-slash relative path or an allowlisted origin; reject schemes, `//`, backslashes and encoded variants |
| Locale path misses | Matcher excludes the prefix or `locale: false` is mismatched | Cover `/`, each locale prefix and an unknown locale; test the redirect target |
| Proxy logs contain cookies/tokens | Full URL or headers logged | Redact; log a request id, route and status only; rotate anything exposed |
| Behaviour differs by deployment | CDN/reverse-proxy ordering differs | Document the effective order; test the actual host; do not infer from local `next dev` |

## Loop analysis

A loop is a fixed point problem. Write the transformation as a function and check the destination against the source:

1. Lowercase the host and strip the default port.
2. Decide whether a trailing slash is canonical and whether the destination adds or removes one.
3. Apply the locale prefix rule in both directions.
4. Compare the resulting destination with the rule's source pattern.
5. If they match, the rule needs a terminal condition: a cookie, a header, a path exception or a host that the destination no longer satisfies.

Test the matrix: apex vs `www`, HTTP vs HTTPS, `/` vs `/en`, `/path` vs `/path/`, preview vs production, and a query string. A rule that passes only one cell is not done.

## Runtime diagnosis

| Next.js | Check |
|---|---|
| 16 | Is the file `proxy.ts`? Is `runtime` absent? Does any import require edge? If edge is mandatory, keep `middleware`. |
| 15 | Which minor? Is Node runtime enabled and configured correctly? Does the package work there? |
| 13–14 | Is the runtime `edge`/`experimental-edge`? Are Node built-ins or native modules imported? |
| Any | Is the bundle small? Is there a top-level database connection, SDK or large parser? Move it out. |

`proxy` being Node-only does not make a database query appropriate. It removes an edge-compatibility constraint but keeps the latency, prefetch and reliability problems.

## Header diagnosis

- Inspect the final response with `curl -sSI`, not the framework's intention.
- Check for duplicate `Content-Security-Policy`, `Strict-Transport-Security` or `Cache-Control` values.
- Remember `next.config` header entries are case-insensitive on the source and the last matching key wins.
- `NextResponse.next({ headers })` is a client-facing shortcut and can override framework expectations; prefer `response.headers.set`.
- Request headers for downstream code use `NextResponse.next({ request: { headers } })`; they are not sent to the browser.
- A `Vary` header may be required when a response depends on `Origin`, `Sec-Fetch-*`, cookies or a custom header; otherwise a shared cache can serve the wrong variant.

## Secret and privacy hygiene

- Do not log `Cookie`, `Authorization`, `Set-Cookie` or full URLs with tokens.
- Do not forward every inbound header to an upstream or external rewrite; use an allowlist.
- Do not put a session payload, internal hostname or signing key in a response header.
- A correlation id should be generated or validated as opaque; a client-supplied id is input, not identity.

## Recovery checklist

- [ ] The layer that produced the response is identified.
- [ ] The symptom is reproduced with a real host/protocol and a minimal request.
- [ ] The matcher is confirmed to run (or not) for that request.
- [ ] The loop or miss is explained by a concrete normalisation step.
- [ ] The runtime and imports match the installed convention.
- [ ] Headers have one owner and the final response is asserted.
- [ ] Open-redirect and secret-logging paths are checked.
- [ ] Assets, API routes, prefetches, RSC navigation, preview and production are re-tested.
- [ ] Authorization remains in the DAL/action, not in this layer.

## Sources

- Next.js, "proxy.js" (execution order, matcher, runtime, RSC rewrites, negative matching), last updated 2026-12-01. https://nextjs.org/docs/app/api-reference/file-conventions/proxy — accessed 2026-12-07.
- Next.js, "NextResponse" (request versus response headers), last updated 2025-12-04. https://nextjs.org/docs/app/api-reference/functions/next-response — accessed 2026-12-07.
- Next.js, "headers" (override behaviour and path matching), last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/headers — accessed 2026-12-07.
- Next.js, "How to handle redirects in Next.js", last updated 2026-11-23. https://nextjs.org/docs/app/guides/redirecting — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (proxy runtime and flags), last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- OWASP, "Unvalidated Redirects and Forwards Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html — accessed 2026-12-07.
- MDN, "Redirections in HTTP", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections — accessed 2026-12-07.
