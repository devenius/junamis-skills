# Auth flows

## Client topology

| Client | Where | Token source | Rule |
|---|---|---|---|
| Browser client | Client components | Cookie or local storage managed by the library | Publishable key only |
| Server client | Per request: server components, actions, route handlers | Cookies read through the framework adapter | Never a module-scope singleton in a request-based server |
| Admin client | Trusted server only | Secret/service_role key | Bypasses RLS; never bundled |
| Native client | Mobile or desktop | Platform secure storage | Publishable key only |

With `@supabase/ssr`, `createBrowserClient` runs in the browser and `createServerClient` runs on the server with the framework's cookie methods. The package is documented as beta: read the changelog for every version between the one in use and the target before upgrading, because breaking changes are not separately labeled.

## Flow choice

- **PKCE** is the documented choice for server-rendered apps and where the docs distinguish it from the implicit flow. The code verifier must survive the redirect, which is why cookie handling matters.
- **Implicit** returns tokens in the URL fragment; it is unsuitable when the server must read the session.
- **OAuth/social** adds a provider redirect. Register the exact callback URL for each environment.
- **Magic link / OTP** depends on email delivery and a correct redirect allow-list.
- **Anonymous sign-in** creates an `authenticated` user with `is_anonymous` in the JWT. It is not the `anon` Postgres role.

## Session lifecycle

1. Sign-in returns an access token (JWT) and a refresh token.
2. The access token is short-lived; the library refreshes it shortly before expiry when `autoRefreshToken` is enabled (the default).
3. A refresh token is single-use. There is a short reuse interval (documented default 10 seconds) for legitimate races such as SSR plus client. Outside that, reuse can revoke the session.
4. Sign-out, password change, security-sensitive actions, inactivity, maximum lifetime or a single-session policy can terminate the session.
5. Limits such as time-box, inactivity and single-session are documented as Pro plan and above, and are enforced at the next refresh, not proactively.

## Cookie rules for SSR

- Set cookies on the response, not only read them.
- Keep the same cookie options on write and delete.
- Do not set a short browser cookie expiry: let Auth own token validity and store the cookie for a long time.
- HTTP-only cookies are feasible only when all app logic is server-side; a client-side app needs to read and refresh tokens.

## Verification

- Sign in, read the user on the server, refresh, sign out, and confirm the session is gone.
- Repeat in two browser contexts to catch shared-client bugs.
- Exercise an expired access token, not only a fresh one.
