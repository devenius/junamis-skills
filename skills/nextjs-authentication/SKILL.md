---
name: nextjs-authentication
description: "Use when identity, session state or permission must be placed and enforced in a Next.js app: choosing stateless or database sessions, setting App Router cookies, building a server-only data access layer, authorizing Server Functions and Route Handlers, handling CSRF and open redirects, rotating or revoking sessions, or keeping per-user and per-tenant data out of shared caches. Covers App Router and Pages Router boundaries plus Next.js 15/16 version gates."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js authentication

## Purpose and activation

Own where a Next.js request establishes identity, where it carries session state, and where permission is actually enforced. The App Router has several entry points that *look* guarded: a proxy redirect, a shared layout, a hidden button, a page-level check. None of them authorizes a direct Server Function call, a nested segment, a parallel slot or a Route Handler.

The outcome is a named session model, an explicit cookie policy, one server-only data access layer (DAL), an authorization check at every sink, an honest CSRF posture, a working revocation path, and cache keys that never mix users or tenants.

Activate when:

- adding sign-in, sign-out, session refresh or "log out everywhere" to a Next.js app;
- deciding between a signed cookie, an encrypted cookie and a database-backed session;
- an admin area, tenant workspace or ownership rule needs a server-side check;
- a proxy/middleware redirect is being treated as the security gate;
- a role change, tenant removal or logout does not take effect until the token expires;
- cookies, `SameSite`, CSRF or a post-login `next` parameter need review;
- per-user data may be entering a shared cache or a multi-tenant query may cross boundaries.

## When not to use

- **Password hashing, MFA, passkeys or credential policy.** Use `authentication-credentials` (planned) or the chosen auth library.
- **OAuth/OIDC protocol details, PKCE, token exchange or provider setup.** Use `authentication-oauth-oidc` (planned); this skill handles the resulting Next.js session.
- **Designing the RBAC/ABAC model itself.** Use `authentication-authorization` (planned); this skill applies the decision at each Next.js boundary.
- **Canonical session semantics outside a framework.** Use `authentication-sessions` (planned).
- **Proxy naming, matchers, redirect mechanics or host checks.** Use `nextjs-middleware`; this skill only decides what may safely live there.
- **Data-layer query design, caching policy or endpoint contracts.** Use `nextjs-data-access`, `nextjs-caching` and `nextjs-backend`.
- **Credential storage, secret rotation or personal-data lifecycle.** Use `security-secrets` (planned) and `security-privacy` (planned).
- **Login page layout, focus handling or error presentation.** Use `nextjs-frontend` and `frontend-accessibility`.
- **A generic threat model or penetration test.** Use `security` or `security-auditing`.

Do not load this skill for a purely visual login form, a cookie consent banner or an authorization-model workshop.

## Project discovery

Record evidence before naming APIs. Framework defaults, cookie behaviour and rendering rules change by major version.

| Area | Evidence to collect |
|---|---|
| Next.js version and router | `node -p "require('next/package.json').version"`, lockfile, `app/` versus `pages/`, `src/` layout. |
| Auth owner | Library and major version, or custom code; which module creates, reads, refreshes and deletes the session. |
| Session storage | Cookie payload, database table, cache, or vendor session store; whether the cookie is signed, encrypted or opaque. |
| Cookie policy | Exact name, `httpOnly`, `secure`, `sameSite`, `path`, `maxAge`/`expires`, domain and prefix. |
| Entry points | Pages, layouts, parallel slots, Server Functions, Route Handlers, proxy/middleware, Pages Router API routes and `getServerSideProps`. |
| Authorization model | Roles, permissions, ownership rules, tenant resolution and where membership is stored. |
| Caching | `cacheComponents`, `use cache`, `use cache: private`, `fetch` cache, route segment config and CDN behaviour. |
| Tests and constraints | Existing auth tests, direct-POST tests, tenant fixtures, browser support, embedded or cross-site flows. |

### Version gates

- **Next.js 16.** `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams` are Promises; synchronous access is removed. `middleware` is deprecated and renamed `proxy`, which runs on the Node.js runtime only. `cacheComponents` replaces the experimental PPR/`dynamicIO`/`useCache` flags, and `use cache: private` is the documented way to cache a scope that reads `cookies()`.
- **Next.js 15.** Async request APIs exist; synchronous `cookies()` is a temporary compatibility path and is deprecated. Middleware can opt into the Node.js runtime (stable from 15.5). Verify the minor, not just the major.
- **Next.js 14 and earlier.** `cookies()` is synchronous; `middleware` is the file convention and normally runs on the edge. Do not paste App Router examples into a Pages Router app.
- **Pages Router.** Use `getServerSideProps`, API routes and `req.cookies`/`res.setHeader`; there are no Server Components, Server Functions or async `cookies()` assumptions.

## Workflow

1. **Discover and map.** Complete the table above. For every entry point, write where identity is established and where permission is checked. Mark the sinks that can be reached without the UI.
2. **Choose or keep the session model.** Prefer the existing auth library's model. If changing it, document payload, lifetime, storage, rotation and revocation before writing code. Use `references/session-models.md`.
3. **Fix cookie mechanics.** Set cookies only in a Server Function or Route Handler. Apply `httpOnly`, `secure`, an appropriate `sameSite`, a narrow `path`, an explicit lifetime and a `__Host-` name where the deployment allows it.
4. **Build the DAL.** Put one `server-only` module in front of identity and data. It resolves the session, fails closed, loads the principal, checks ownership or tenant membership and returns a narrow DTO. Use `cache` from React only as per-render deduplication.
5. **Place optimistic checks.** Use proxy for coarse redirects and static-route protection only. Read the cookie; do not query the database or make an authorization decision there. Use `references/authorization-boundaries.md`.
6. **Enforce at every sink.** Add a fresh check inside each Server Function and Route Handler, including resource ownership and tenant membership. Return `401`/`403` or a safe action error; never rely on the page, layout or hidden control.
7. **Close CSRF and redirect gaps.** Decide whether `SameSite` is sufficient for the flow, add an origin check where it is not, and validate every post-login return URL against a relative path or allowlist. Use `references/cookies-and-csrf.md`.
8. **Verify and report.** Exercise unauthenticated, wrong-role, wrong-tenant, expired, revoked and direct-call paths, inspect the `Set-Cookie` response, and confirm cached responses cannot cross users. Report the model, the checks, evidence and residual risks.

### Authorization placement

| Entry point | Safe responsibility | Not a security boundary |
|---|---|---|
| Proxy / middleware | Cookie-presence redirect, coarse route filtering, static-route gating | Direct Server Function calls, nested segments, a different host, database-backed role checks |
| Layout | Shell rendering, shared navigation, streaming composition | Child pages, parallel slots, the RSC payload, later navigations (layouts persist and do not re-render) |
| Page / Server Component | Render-time gating, DTO selection, user-specific UI | Mutations, other entry points, cached static routes |
| Server Function | Re-resolve caller, validate input, check role/ownership/tenant, return a narrow result | "Only rendered for admins"; the action is a public POST endpoint |
| Route Handler | Authenticate, authorize, validate, return `401`/`403`/`404` deliberately | Proxy coverage, CORS alone, hidden UI |
| DAL | Centralize session verification, data access and authorization | A substitute for checking the caller in a mutation that bypasses it |

## Correctness and security

**Session verification fails closed.** Decrypt or look up the cookie, validate signature, expiry and revocation state, then load the principal. Treat any parse error, missing record or expired session as unauthenticated. Keep signing keys and full payloads server-side; return only the fields the UI needs.

**Cookies.** `cookies()` is read-only in Server Components. `set` and `delete` belong in a Server Function or Route Handler, and deletion requires the same domain and protocol as the original cookie. `httpOnly` blocks script access but not CSRF; `secure` is mandatory in production; `sameSite=lax` is a common default, `strict` may break inbound links, and `none` requires `secure` and a deliberate cross-site design. `__Host-` requires `secure`, `path=/` and no `domain`.

**CSRF and redirects.** Server Actions accept POST only and compare `Origin` with `Host`/`X-Forwarded-Host`; that helps, but it is not a complete CSRF design for custom Route Handlers or unusual proxy topologies. Understand the `SameSite` behaviour of the chosen flow and add origin or Fetch Metadata checks where needed. After login, accept only a relative return path or a URL on an explicit allowlist; reject schemes and hosts you did not choose.

**Cache and tenancy.** Never cache a per-user response under a shared key. With Cache Components, read the session inside `use cache: private`, or resolve the user first and pass only the stable user id into a plain `use cache` function; keep cache keys and tags free of tokens, emails and other sensitive values. Resolve the tenant from trusted server data, verify membership at the data layer and include tenant identity in every query that can cross a boundary. See `references/cache-and-tenancy.md`.

**DTOs and taint.** Pass narrow objects to Client Components. Use `server-only`, explicit column selection and, where available, React taint APIs to catch accidental exposure. A serialized session object is a data leak even when the client is "trusted".

## Performance, accessibility and operations

- A layout-level `await` on the session delays the whole segment, including `{children}`; push session reads down into a component inside `<Suspense>` so the static shell can stream first.
- Session verification on every request is a database or crypto cost. Cache only within a render pass, measure before adding a shared cache, and never cache across principals.
- Login, logout and error states need labels, focus management, a visible pending state and an accessible error summary; route to `frontend-accessibility`.
- Make revocation observable: record session creation, rotation, logout, "log out everywhere" and privileged role changes without logging tokens or passwords.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Proxy treated as the gate | Reproduce a direct Server Function POST and a nested route; move the check into the DAL and the action. |
| Layout gate | A layout does not gate children or parallel slots; check the page, slot and data function itself. |
| Authorization by UI | Remove the hidden-control assumption; add a server-side role/ownership check and a forbidden-request test. |
| IDOR | Check the record owner or tenant membership, not only that a session exists; return `404` where disclosure matters. |
| Shared-cache leak | Find the cache key and scope, remove per-user data from shared entries, and test two users against the same URL. |
| Weak cookies | Add `httpOnly`, `secure` in production and a deliberate `sameSite`; re-check embedded or cross-site flows before changing it. |
| No rotation | Issue a new session on login and privilege elevation; invalidate the old identifier. |
| No revocation | Add a session row, version counter or denylist; make logout and password change invalidate every device as required. |
| CSRF gap | Add origin/Fetch Metadata validation to cookie-authenticated writes; do not accept GET for state changes. |
| Open redirect | Parse the return URL, allow only relative paths or listed origins, and test `//evil.example`, absolute URLs and encoded variants. |
| Secret leak | Remove session payloads and keys from client props, logs and error output; rotate anything exposed. |
| Stale claims | Re-read role and tenant membership at the data layer instead of trusting a long-lived token alone. |
| Blocked | Report the missing auth library, session store, authorization model or revocation mechanism; do not invent one. |

## Verification and completion criteria

Use the project's commands and distinguish **passed**, **failed** and **not run**.

```bash
pnpm exec tsc --noEmit
pnpm test -- <auth-pattern>
pnpm build
pnpm start          # or the project's production preview command
```

Add task-specific evidence:

- anonymous, wrong-role and wrong-tenant requests rejected at the page, action and handler;
- a direct POST to each Server Function without the UI, with an expired session, and with another user's resource id;
- `Set-Cookie` inspected for name, `httpOnly`, `secure`, `sameSite`, `path` and expiry in the deployed-like environment;
- logout, "log out everywhere", password change and demotion invalidate access before the old expiry;
- a CSRF test from a foreign origin and an open-redirect test for the post-login destination;
- two users (and two tenants) request the same URL and receive different, non-leaking responses;
- a cached page or `use cache` entry cannot read another principal's session or rows.

Complete when the session model, cookie policy, DAL checks, per-mutation authorization, CSRF posture and revocation path are written down; every sink has a check; cache and tenant isolation are tested; and unverified assumptions are reported.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-data-access` — the data layer where session checks and queries meet.
- `nextjs-backend` — Server Function and Route Handler contracts that must call the checks.
- `nextjs-middleware` — proxy/middleware mechanics, matchers and runtime; this skill decides what may live there.
- `nextjs-caching` — cache keys, invalidation and Cache Components.
- `nextjs-testing` — direct-call, cross-tenant and negative-path tests.
- `security` — threat framing, controls and verification method.
- `react-rendering` — server/client boundaries, streaming and Suspense placement.
- `frontend-accessibility` — accessible login, logout and error experiences.
- `authentication` (planned), `authentication-authorization` (planned), `authentication-sessions` (planned), `authentication-credentials` (planned), `authentication-oauth-oidc` (planned) — canonical homes for the auth concern.
- `better-auth` (planned), `better-auth-sessions` (planned), `identity-providers` (planned) — concrete library/provider guidance when selected.
- `security-web-security` (planned), `security-secrets` (planned), `security-privacy` (planned) — CSRF, secrets and personal-data depth.

## External recommendations

`supabase-platform` is optional and conditional: use it only when Supabase is the selected identity/database platform and the project has opted in. It is not an authorization design or a substitute for the DAL. Its registry entry was verified 2026-12-07 as MIT with an upstream repository present; re-check availability and licence before use. First-party fallback: this skill plus `authentication` (planned) and `nextjs-data-access`.

## Sources

- Next.js, "How to implement authentication in Next.js", last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js, "How to think about data security in Next.js", last updated 2026-11-11. https://nextjs.org/docs/app/guides/data-security — accessed 2026-12-07.
- Next.js, "How to implement authentication with Cache Components", last updated 2026-12-01. https://nextjs.org/docs/app/guides/authentication-with-cache-components — accessed 2026-12-07.
- Next.js, "cookies", last updated 2026-11-23. https://nextjs.org/docs/app/api-reference/functions/cookies — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16", last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js, "Mutating data", last updated 2026-10-14. https://nextjs.org/docs/app/getting-started/mutating-data — accessed 2026-12-07.
- OWASP, "Cross-Site Request Forgery Prevention Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, "Session Management Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — accessed 2026-12-07.
- MDN, "Using HTTP cookies" and "Set-Cookie", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Session models](references/session-models.md) | Choosing stateless versus database sessions, defining payload and lifetime, or designing rotation, refresh and multi-device revocation |
| [Authorization boundaries](references/authorization-boundaries.md) | Mapping proxy, layout, page, Server Function, Route Handler and DAL responsibilities, or fixing a bypass |
| [Cookies and CSRF](references/cookies-and-csrf.md) | Setting cookie flags, handling cross-site flows, adding origin/CSRF protection, or validating a post-login return URL |
| [Cache and tenancy](references/cache-and-tenancy.md) | Keeping per-user data out of shared caches, using `use cache: private`, or testing cross-tenant isolation |
| [Sources](references/sources.md) | Checking which Next.js, OWASP or MDN page supports a claim, or recording dated evidence |
