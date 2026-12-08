# Hooks and sessions

Load when wiring `handle`, `handleFetch` or `handleError`, populating `locals`, setting session cookies, or debugging an origin/CSRF problem.

## Hook files

| File | Runs | Typical contents |
|---|---|---|
| `src/hooks.server.js` | Server startup and every request | `handle`, `handleFetch`, `handleError`, `init` |
| `src/hooks.client.js` | Browser startup and navigation | `handleError`, `init` |
| `src/hooks.js` | Both | `reroute`, `transport` |

Hooks modules run when the app starts, so they are a place to initialize a database client. Do not open per-request resources at module scope.

## `handle`

```js
import { redirect } from '@sveltejs/kit';

/** @type {import('@sveltejs/kit/hooks').Handle} */
export async function handle({ event, resolve }) {
  const sessionId = event.cookies.get('session');
  event.locals.user = sessionId ? await getUserForSession(sessionId) : null;

  // Match a segment of the matched route, not the raw pathname: encoded paths such as
  // /%61dmin still reach /admin, and route groups such as /(app)/admin break prefix checks.
  if (!event.locals.user && (event.route.id ?? '').split('/').includes('admin')) {
    redirect(303, '/login');
  }

  return resolve(event);
}
```

- Runs for every request, including during prerendering. Check `building` from `$app/env` before doing work that must not happen at build time.
- Defaults to `resolve(event)` when unimplemented.
- Compose multiple hooks with `sequence()` from `@sveltejs/kit/hooks`.
- `resolve(event, options)` accepts `transformPageChunk`, `filterSerializedResponseHeaders` and `preload`.
- `resolve` never throws; it returns a `Response` with the right status. A throw elsewhere in `handle` is treated as fatal.
- Static and already-prerendered assets bypass `handle`.
- For remote-function requests, `route`, `params` and `url` describe the calling page, not the endpoint. Never use them for authorization inside remote functions.
- `handle` runs before a form action and does not rerun before the `load` that follows the action. If an action changes the session, update `locals` there too.
- Populate `event.locals` with a typed shape declared in `src/app.d.ts` (`App.Locals`).

## `handleFetch`

Wraps server-side `event.fetch` inside endpoints, `load`, actions, `handle`, `handleError` and `reroute`.

```js
/** @type {import('@sveltejs/kit/hooks').HandleFetch} */
export async function handleFetch({ event, request, fetch }) {
  if (request.url.startsWith('https://api.internal.example/')) {
    request.headers.set('cookie', event.request.headers.get('cookie') ?? '');
  }
  return fetch(request);
}
```

Same-origin requests forward `cookie` and `authorization` unless `credentials: 'omit'`. Cross-origin requests only get cookies for the app's own subdomains. Sibling subdomains need manual forwarding, and only to hosts you trust - otherwise you leak the session.

## `handleError`

```js
/** @type {import('@sveltejs/kit/hooks').HandleServerError} */
export function handleError({ kind, error, event }) {
  const errorId = crypto.randomUUID();
  console.error({ errorId, kind, error, path: event.url.pathname });

  if (kind === 'unknown') return { message: 'Something went wrong', errorId };
  return { ...error, errorId };
}
```

- `kind` is `'app'` (from `error()`), `'framework'` (404, 405, 413, ...), `'validation'` (remote function input, server only) or `'unknown'`.
- `'app'` and `'framework'` errors are already safe to expose. `'unknown'` errors may contain stack traces or secrets.
- It must never throw. Redirects are not errors and never reach it.
- Return an object matching `App.Error`; required extra properties must always be returned.
- The client hook receives `HandleClientError` with a `NavigationEvent`, not a `RequestEvent`.

## Other hooks

- `init` - asynchronous startup work such as connecting a pool.
- `reroute` - map a URL to a route id before `handle`; must be pure and idempotent.
- `transport` - encode/decode custom types across the server/client boundary.

## Sessions and cookies

- Store an opaque, high-entropy session id in an `httpOnly` cookie; keep the user data server-side.
- SvelteKit defaults `httpOnly` to `true`, `secure` to `true` outside development, and `path` to `/`. Set `sameSite`, `maxAge`/`expires` and any domain explicitly.
- `sameSite: 'lax'` is a common default for first-party apps; use `'strict'` or CSRF tokens where the threat model requires it, and understand cross-site login flows before choosing `'none'` (which requires `secure`).
- Rotate the session id on login and privilege change; delete the cookie and server record on logout.
- A cookie set in an action is visible to the browser after the response, but `locals` in that same request is not recomputed.
- Prefix conventions (`__Host-`) and encryption/signing are covered by `security-secrets` and `authentication-authorization`; this skill covers the SvelteKit plumbing.

## Origin and CSRF

- SvelteKit rejects cross-origin form-like `POST`, `PUT`, `PATCH` and `DELETE` requests unless the origin is trusted. Checks run in production, not local development.
- SvelteKit 3 uses `csrf.trustedOrigins` (default `[]`); `csrf.checkOrigin` is deprecated and removed in 3.0. Allow an origin only when a trusted third party must post forms.
- Set `paths.origin` when the origin cannot be derived from the request. Behind `adapter-node`, set `ORIGIN` or trusted `PROTOCOL_HEADER`/`HOST_HEADER`/`PORT_HEADER`.
- Never "fix" a CSRF rejection by trusting `*` or disabling the check. Find the actual origin mismatch.

## Authorization placement

- `handle` for broad route-scoped protection (match `event.route.id`, not `pathname`) and to populate identity.
- The specific server `load`, action or endpoint for resource-level checks.
- Not a layout `load` alone: it is cached across navigations and runs concurrently with page loads.
- Shared guards can use `getRequestEvent()` from `$app/server`, but they must read `locals`, not `params` or `url`, as proof of identity.

## Verification

- Request a protected route without a session, with a valid session and with another user's session.
- Confirm unauthorized requests do not reach the database.
- Inspect `Set-Cookie` flags and expiry; confirm logout removes the session server-side.
- Force an unknown error and confirm a generic response with a logged correlation id.
- Send a cross-origin POST to a production build and confirm rejection.
