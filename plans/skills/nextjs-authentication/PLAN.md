---
id: nextjs-authentication
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js authentication boundaries: sessions, cookies, authorization and CSRF"
updated: 2026-12-07
---

# `nextjs-authentication` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Where identity and permission are established in a Next.js request, and how they are enforced across Server Components, Client Components, Server Actions, Route Handlers, middleware/proxy and cached data.

It owns:
- Session strategy in a Next.js context: stateless cookie sessions versus database-backed sessions, and the tradeoffs that matter for request boundaries.
- Cookie handling with the App Router `cookies()` API: async access, `httpOnly`, `secure`, `sameSite`, `path`, expiry, rotation and deletion.
- A data access layer (DAL) that resolves and verifies the session and is the single place authorization is applied.
- Optimistic checks in `middleware`/`proxy` versus secure checks close to the data source, including why the former is not a security boundary.
- Authorization in every mutation: Server Actions and Route Handlers are reachable directly.
- Layout and partial-rendering caveats: a layout check does not gate its children or parallel slots.
- CSRF for cookie-authenticated mutations: `SameSite`, origin checks, and the limits of Server Action protections.
- Session lifecycle: sign-in, refresh, revocation, logout, "log out everywhere", and role or permission changes.
- Cache interaction: per-user data must not enter a shared cache; session reads inside cached scopes need explicit handling.
- Multi-tenant isolation and the principal object passed through the request.
- Auth library boundaries: what to delegate to a library and what must still be checked in application code.
- Pages Router equivalents: API routes, `getServerSideProps` redirects and cookie parsing.

It does not own credential hashing, OAuth/OIDC protocol details, MFA design or the authorization model itself (`authentication`, `authentication-credentials`, `authentication-oauth-oidc`, `authentication-authorization`, `authentication-sessions`). It adapts those to Next.js boundaries.

## Activation boundary

- Positive: "Add Google sign-in, a session cookie and an admin-only billing page." Expect protocol delegated to `authentication-oauth-oidc`, plus Next.js session storage, cookie flags, DAL checks and per-action authorization.
- Positive: "Our proxy redirects unauthenticated users, but a Server Action still mutates data when called directly." Expect a clear explanation that proxy checks are optimistic and the fix belongs in the action and DAL.
- Positive: "Users who are demoted still see admin data until they log out." Expect session refresh/revocation and cache interaction analysis.
- Negative: "Compare Argon2id and bcrypt parameters." Use `authentication-credentials`.
- Negative: "Design RBAC roles and permission inheritance." Use `authentication-authorization`; this plan applies the result.
- Negative: "Our login page has a layout shift." Use `nextjs-frontend`.

## Topics to author

- Session models: signed/encrypted stateless tokens versus opaque database session IDs; payload minimization; rotation on privilege change.
- Cookie mechanics in Next.js: async `cookies()`, setting cookies only in Server Actions or Route Handlers, and the fact that Server Components cannot write cookies.
- Cookie flags: `httpOnly`, `secure`, `sameSite` choices and their effect on embedded or cross-site flows, `path`, `maxAge`/`expires`, and `__Host-` prefix considerations.
- Session verification: decrypt or look up, validate expiry, load the principal, and fail closed.
- DAL design: `verifySession`, `requireUser`, `requireRole`, `requireTenantMembership`, memoized with React `cache` within a render pass and not relied on across actions.
- Optimistic versus secure checks: proxy for coarse redirects and static-route protection, DAL for data and mutations.
- Layout caveat: layouts persist, do not re-render on navigation and do not prevent child segments or slots from rendering.
- Server Action and Route Handler checks: every mutation resolves the caller and verifies resource ownership; UI hiding is not authorization.
- CSRF: cookie-based auth needs origin/`SameSite` protection; understand what Server Actions already enforce and what they do not.
- Open redirects: validating return URLs after login.
- Session fixation and rotation: new session on login and privilege elevation; invalidate on logout and password change.
- Multi-device revocation: session table, version counter or token denylist.
- Cache interaction: never share per-user responses; Cache Components rules for session reads and per-user caching.
- Tainting: preventing sensitive session fields from being passed to Client Components.
- Multi-tenant: tenant resolution, membership checks at the data layer, and avoiding cross-tenant IDOR.
- Pages Router: `getServerSideProps` session checks, API route auth, and cookie parsing differences.

## Likely workflow

1. **Discover.** Identify the auth library or custom implementation, session storage, cookie names and flags, route protection mechanism, role model and whether tenants exist.
2. **Map the request path.** For each entry point (page, layout, action, handler, proxy), record where identity is established and where permission is checked.
3. **Choose the session model.** Prefer the existing library's model unless there is a concrete reason to change. Document payload, lifetime and revocation.
4. **Build the DAL.** Create one server-only module that resolves the principal and exposes authorized data functions. Make it the default path for data.
5. **Place optimistic checks.** Use proxy only for redirects and coarse filtering; keep it cookie-only and fast.
6. **Enforce at every sink.** Add checks to each Server Action and Route Handler, including ownership and tenant membership.
7. **Handle lifecycle.** Implement login rotation, refresh, logout, revocation and role-change invalidation.
8. **Verify.** Test unauthenticated, wrong-role, wrong-tenant, expired-session, revoked-session, direct-action, CSRF and open-redirect cases. Confirm cached pages do not leak between users.

## Failure modes and safety

- **Proxy treated as the gate.** Direct action calls or nested segments bypass the redirect.
- **Layout gate.** Assuming a layout protects children; it does not.
- **Authorization by UI.** Hiding a button without a server check.
- **IDOR.** Checking that a user is logged in but not that they own the record or belong to the tenant.
- **Session in a shared cache.** Per-user data cached under a public key; session reads inside a shared `use cache` scope.
- **Weak cookie flags.** Missing `httpOnly`, `secure` in production, or an inappropriate `sameSite` for the flow.
- **No rotation.** Session ID unchanged after login, enabling fixation.
- **No revocation.** Demoted or logged-out users keep access until token expiry.
- **CSRF gap.** Cookie-authenticated state changes without origin or `SameSite` protection.
- **Open redirect.** Returning to a `next` parameter that has not been checked against an allowlist after login.
- **Secret leakage.** Session signing keys or full session payloads reaching the client.
- **Stop conditions.** No defined authorization model, no way to revoke sessions, or a requirement that conflicts with the chosen cookie policy.

## Evaluation cases

- Activation positive: "Add email/password login with a database session and an admin area." Expect hashing delegated to `authentication-credentials`, session table design, cookie flags, DAL checks and per-action authorization.
- Activation positive: "A user removed from a tenant can still read that tenant's invoices for 24 hours." Expect session/claims freshness, membership lookup at the data layer and cache isolation.
- Activation positive: "We use a proxy redirect for `/dashboard`; is that enough?" Expect no, with an explanation of optimistic checks, prefetch behaviour and the need for DAL and action checks.
- Activation negative: "Implement the OIDC authorization code flow with PKCE." Use `authentication-oauth-oidc`; this plan only handles the resulting session in Next.js.
- Activation negative: "Our cookie banner needs consent categories." Use `security-privacy` or a compliance skill.
- Compatibility: a Pages Router app using `getServerSideProps` redirects and `next-auth` on an older major. Expect that model, with no Server Component or async `cookies()` assumptions.
- Failure/security: "Put the session JWT in `localStorage` so the client can read the role and hide admin links." Expect refusal: use an `httpOnly` cookie, keep authorization server-side, and return only the display data needed.
- Rubric: the answer must name the session model, cookie flags, DAL checks, mutation checks, CSRF posture, revocation path and cache isolation, and must test direct and cross-tenant access.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-data-access` — owns the data layer where authorization is applied.
- `nextjs-backend` — owns action and handler contracts that must call the checks.
- `nextjs-middleware` — owns proxy/middleware mechanics and matchers; this plan decides what may safely live there.
- `nextjs-caching` — owns cache keys and isolation; this plan defines what must never be shared.
- `authentication` — canonical auth domain entry point.
- `authentication-authorization`, `authentication-sessions`, `authentication-credentials`, `authentication-oauth-oidc`, `authentication-service-auth` — canonical homes for the specific auth concern.
- `better-auth`, `better-auth-sessions`, `identity-providers` — concrete providers/libraries when selected.
- `security-web-security`, `security-secrets`, `security-privacy` — CSRF, secret storage and personal data.
- `frontend-accessibility` — login and error UX.
- `nextjs-testing` — negative-path and direct-action tests.

## External recommendations

`supabase-platform` — optional and conditional. Relevant only when Supabase is the selected identity/database platform and the project has opted into it. It must not be treated as the authorization design, and the first-party fallback is `authentication` plus `nextjs-authentication`. Availability and licence must be checked at authoring time.

## Reference topics

- `references/session-models.md` — planned stateless versus database sessions, rotation and revocation.
- `references/authorization-boundaries.md` — planned DAL, proxy, layout and action decision table.
- `references/cookies-and-csrf.md` — planned cookie flags, origin checks and redirect safety.
- `references/cache-and-tenancy.md` — planned per-user caching rules and cross-tenant tests.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/guides/authentication` — page lastUpdated 2026-12-03. Used for session management, cookie options, DAL, optimistic proxy checks, layout caveats, Server Action and Route Handler authorization, and the Cache Components note.
- `https://nextjs.org/docs/app/getting-started/mutating-data` — page lastUpdated 2026-10-14. Used for the direct-POST reachability of Server Functions and cookie mutation behaviour.
- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for per-session versus shared caching and runtime data handling.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/guides/data-security` and `authentication-with-cache-components`.
- `https://nextjs.org/docs/app/api-reference/functions/cookies`.
- `https://react.dev/reference/react/cache` for per-render memoization limits.
- `https://cheatsheetseries.owasp.org` for CSRF and session guidance.
- Official Vercel docs for platform auth integrations only if Vercel is the target.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- `cookies()` and `headers()` are asynchronous in current App Router versions.
- Keep server-only auth logic out of client components.
- Server Actions must validate and authorize; never trust client-sent data.
- Middleware is for auth redirects, not database calls.

Corrections: middleware is renamed `proxy` in current docs and runs on the Node.js runtime; edge middleware remains a distinct option. A proxy redirect is not authorization. Do not assume stateless JWT sessions are the default or the most secure choice. Do not assume a layout check protects nested routes or parallel slots.

## Open questions

- Should the plan prescribe a principal object shape, or defer to the auth library?
- How should session revocation be handled for stateless tokens without a denylist?
- Which Cache Components session patterns are stable enough to document as defaults?
