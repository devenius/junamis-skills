# Supabase Auth integration

## When to load this reference

Load when the app uses Supabase Auth, `@supabase/supabase-js` with `@supabase/ssr`, Supabase RLS with `auth.uid()`/`auth.jwt()`, or Supabase Auth hooks.

## Detect and pin

| Evidence | What to record |
|---|---|
| Packages | `@supabase/supabase-js`, `@supabase/ssr` versions; framework adapter. |
| Project | Project URL, project ref, environment, region, signing-key model. |
| Keys | Publishable (`sb_publishable_...`) in the client; secret (`sb_secret_...`) server-only; legacy `anon`/`service_role` still in use? |
| Session | Cookie name `sb-<project_ref>-auth-token`; SSR or browser storage; refresh location. |
| Data | Tables, RLS enabled, policies for `anon` and `authenticated`, `auth.uid()`/`auth.jwt()` use. |
| Hooks | Postgres or HTTP auth hooks; custom access token; secret; timeout budget. |
| Admin | Where the secret key is used; whether it is used for user requests. |
| MFA | Factors enabled; AAL and policy. |

## Key model

Supabase API keys identify the application component; Auth identifies the user.

| Key | Format | Access | Use |
|---|---|---|---|
| Publishable | `sb_publishable_...` | Low; maps to `anon` or `authenticated` | Browser, mobile, CLI, shipped code. |
| Secret | `sb_secret_...` | Elevated; maps to `service_role` and bypasses RLS | Server, Edge Function, admin job only. |
| Legacy `anon` | JWT | Low | Deprecated; migrate to publishable. |
| Legacy `service_role` | JWT | Elevated | Deprecated; migrate to secret. |

Current Supabase docs state the legacy `anon` and `service_role` keys are being deprecated in early 2027. Both key systems work during the transition; creating new keys does not revoke legacy keys.

Supabase also documents that a secret key is blocked in a browser by `User-Agent` matching and returns 401. That is a safety net, not a license to ship it. A secret key bypasses every RLS policy; if it leaks, rotate it.

## Client boundaries

| Context | Client | Key |
|---|---|---|
| Browser component, mobile, CLI | `createBrowserClient` or `createClient` with publishable key | Publishable |
| Server Component, Server Action, Route Handler, loader | `createServerClient` with request cookies and publishable key | Publishable |
| Explicit admin path | Server-only client with secret key | Secret |
| Edge Function called with a secret | `@supabase/server` `withSupabase` or equivalent, verify the caller | Secret |

Never use the secret-key client as the default server client. If every request uses it, RLS is bypassed and any authorization bug becomes cross-tenant data access.

## Session verification

Supabase's SSR guide is explicit:

- `getClaims()` verifies the access token. With asymmetric signing keys (default for new projects) it verifies locally against cached JWKS; with symmetric keys it calls the Auth server. Use it to protect pages and data.
- `getUser()` makes a network call and returns a fresh user record. Use it when you need current user data.
- `getSession()` reads the session from storage without revalidating. Do not trust its user object in server code or shared cookie storage.

The SSR client refreshes tokens in a proxy/middleware or per-request server client depending on the framework. Follow the framework's current pattern. Two refresh loops can trigger refresh-token reuse detection and sign users out; Supabase allows a short reuse window for the normal SSR round trip but revokes the session on a genuine reuse.

When cookies are refreshed, carry the cache headers (`Cache-Control`, `Expires`, `Pragma`) to the response. A CDN-cached response containing `Set-Cookie` can sign one user in as another.

## RLS and authorization

- Enable RLS on every table exposed through the Data API.
- Write policies for `anon` and `authenticated`. Policies do not apply to `service_role` because it has `BYPASSRLS`.
- Postgres checks table grants before RLS. A missing grant is a permission error; a non-matching policy returns an empty result.
- `auth.uid()` returns the authenticated user's ID; `auth.jwt()` exposes verified claims. Use them in policies, and still check resource ownership.
- A publishable key does not make the user anonymous when a user JWT is present. The key identifies the app; the JWT identifies the user.
- Do not put authorization only in the client. RLS is a database boundary; server code using the secret key bypasses it and must enforce its own checks.

## Custom claims and hooks

- The Custom Access Token hook can add claims to the JWT. It can be a Postgres function or an HTTP hook.
- HTTP hooks follow Standard Webhooks: `webhook-id`, `webhook-timestamp`, `webhook-signature`. Verify with a Standard Webhooks library using the hook secret.
- Documented limits: 20 KB payload, 5 s total budget, retries on 429/503 with a short backoff. Return JSON with the correct `Content-Type`.
- Postgres hooks run in a transaction and have a shorter budget. Grant execute to `supabase_auth_admin`, revoke from `authenticated`, `anon` and `public`.
- Do not use `security definer` casually; the dashboard-created function may run with broad owner privileges. Prefer explicit grants.
- Claims are in the token until refresh. A changed claim does not retroactively change issued tokens.

## Organizations and tenancy

Supabase does not impose an organization model on Auth. Tenants are application tables. That means:

1. Define tenant membership in your schema and enforce it in RLS and server code.
2. Never accept a tenant ID from the request as proof of membership.
3. If you add a tenant claim via the access-token hook, treat it as a cache and re-check membership on privileged writes.
4. Test a cross-tenant read with a valid user token and a foreign tenant ID.

## Events and webhooks

Auth hooks are synchronous parts of the auth flow, not general user-provisioning webhooks. Database webhooks can be built with triggers and `pg_net`, but delivery and authentication are your design. If you build one:

- Sign and verify the payload; do not expose an unauthenticated user-creation endpoint.
- Deduplicate and make the handler idempotent.
- Keep the handler within the timeout; move slow work to a queue.
- Reconcile users and memberships periodically.

## Test cases

1. Publishable key cannot bypass RLS.
2. Secret key is absent from the browser bundle.
3. `getSession()` is not used as the server authorization check; `getClaims()` or `getUser()` is.
4. A valid user token cannot read another tenant's rows.
5. A request with only the publishable key and no user JWT sees only `anon` data.
6. A revoked/expired access token is rejected.
7. Refresh happens in one place; a reused refresh token revokes the session.
8. Cached responses do not carry another user's `Set-Cookie`.
9. An unsigned HTTP hook is rejected.
10. A custom claim change takes effect only after token refresh.

## Sources

- Supabase, *API keys*, https://supabase.com/docs/guides/api/api-keys — accessed 2026-12-08.
- Supabase, *Server-side rendering*, https://supabase.com/docs/guides/auth/server-side/nextjs — accessed 2026-12-08.
- Supabase, *Auth Hooks*, https://supabase.com/docs/guides/auth/auth-hooks — accessed 2026-12-08.
- Supabase, *Row Level Security*, https://supabase.com/docs/guides/database/postgres/row-level-security — accessed 2026-12-08.
- Supabase, *Auth*, https://supabase.com/docs/guides/auth — accessed 2026-12-08.
