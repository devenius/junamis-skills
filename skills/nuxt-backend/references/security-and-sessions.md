# Cookies, sessions, CORS, headers and authorization

## When to load this reference

Load when a handler sets or reads cookies, needs a session, serves cross-origin callers, adds security headers, or decides where authorization runs. Model design beyond the Nuxt boundary belongs to `authentication` and `authentication-authorization`.

## Cookies

Two APIs, two contexts:

- **Vue side:** `useCookie(name, options)` returns an SSR-friendly ref. Options include `httpOnly`, `secure`, `sameSite`, `maxAge`, `expires`, `path`, `domain`, `watch`, `readonly` and `default`. It only works inside the Nuxt context.
- **Server routes:** use h3 helpers `getCookie`, `setCookie`, `deleteCookie` and `parseCookies` on the event.

```ts
export default defineEventHandler((event) => {
  setCookie(event, 'theme', 'dark', {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  return { ok: true }
})
```

Rules:

- `httpOnly` for anything a script must not read; `secure` in production; `sameSite: 'lax'` or `'strict'` unless a cross-site flow requires `'none'` (which also requires `secure`); explicit `path`.
- A cookie is client-controlled. Never store a role, tenant or price in a plain cookie and trust it.
- Beware conflicting writes: a cookie set in `useCookie` and again in a server route can overwrite each other.

## Sealed sessions (Nuxt 4.6+)

```ts
import { defineHandler, useSession } from 'nuxt/server'

export default defineHandler(async (event) => {
  const session = await useSession<{ userId?: string }>(event, {
    maxAge: 60 * 60 * 24 * 7,
  })
  await session.update(data => ({ ...data, userId: 'u_123' }))
  return { userId: session.data.userId }
})
```

- The data is sealed with iron and travels **in the cookie**, default name `nuxt-session`, with `httpOnly`, `secure`, `sameSite: 'lax'` and `path: '/'`.
- Without a `password`, it is sealed with a secret derived from `runtimeConfig.appSecret`. Set `NUXT_APP_SECRET` per environment; generate at least 32 random bytes (`openssl rand -base64 32`). Keep it stable across instances and deployments or everyone is signed out.
- A configured `password` must be at least 32 characters.
- The cookie is limited to what a browser accepts; a session over 4096 bytes throws. Store large state server-side and keep an id in the session.
- The unsealed data is readable by the server, not the client, but it is still client-held state: treat it as tamper-evident, not as a database.
- h3 ships same-named session helpers. Under the Nitro server builder the auto-imported names may resolve to h3's, which use a different cookie name and configuration and are **not** interchangeable with `nuxt/server`'s. Import explicitly.
- The sealed format may change in a minor release; existing sessions are re-sealed on the next write.

## Authorization

- Resolve the principal on the server from a session, token or trusted proxy header.
- Check the permission against the resource, not only the route: `can(user, 'update', project)`.
- Run the check inside the handler or the data function it calls. Middleware, route rules and hidden UI are not boundaries.
- Derive `tenantId`, `ownerId` and role from the principal, never from the request body.
- Return `401` for no principal and `403` for a failed permission; reserve `404` for a deliberate concealment policy.
- Add a negative test that calls the handler directly as the wrong user.

## CSRF and cross-origin requests

- Cookie-authenticated state-changing requests need CSRF protection: a same-site cookie policy, an origin check, a CSRF token, or a combination.
- Do not accept `GET` for a mutation.
- If the API is called cross-origin with credentials, `Access-Control-Allow-Origin` cannot be `*`; echo an allow-listed origin and set `Vary: Origin`.

## CORS

Two documented options:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  routeRules: {
    '/api/**': { cors: true },
  },
})
```

or `handleCors` from `nuxt/server` inside a handler when the policy is per-route and dynamic. Customize allowed origins, methods and headers rather than enabling a blanket wildcard; answer `OPTIONS` preflight intentionally. CORS protects browsers, not the endpoint: a non-browser client ignores it, so authorization is still required.

## Security headers

Headers can be set per route with route rules:

```ts
routeRules: {
  '/**': {
    headers: {
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'x-frame-options': 'DENY',
    },
  },
}
```

- Add `Content-Security-Policy` deliberately; Nuxt's inline payload and hydration scripts mean a strict policy needs nonces or hashes and must be tested.
- `Strict-Transport-Security` only over HTTPS and only when the domain is ready.
- `Cache-Control: no-store` on authenticated responses; never let a shared cache store a per-user response.
- Route rules may be applied by the hosting platform, so verify the headers on the deployed response, not only in dev.

## Secrets

- Private keys live in `runtimeConfig` (non-`public`) or `NUXT_*` environment variables, never in `public` or source.
- `runtimeConfig.appSecret` is reserved by Nuxt. Modules derive purpose-specific secrets with `deriveSecret('purpose')`.
- Rotate a leaked secret, then invalidate the sessions or signatures that depended on it.
- Do not log cookies, tokens, authorization headers or bodies.

## Checklist

- [ ] Cookie flags are explicit and appropriate.
- [ ] Session data is small, sealed with a stable secret, and not trusted for authorization decisions beyond the identity it proves.
- [ ] Authorization checks the resource, runs in the handler, and derives identity from the request, not the body.
- [ ] CORS is allow-listed and preflight is handled.
- [ ] Security headers are verified on the deployed response.
- [ ] No secret or session value appears in logs, HTML or payloads.
