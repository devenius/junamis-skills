# Sessions and API routes

## Cookies

```ts
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'

const SESSION_COOKIE = '__Host-session'
const options = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const

export function setSessionCookie(token: string) {
  setCookie(SESSION_COOKIE, token, { ...options, maxAge: 60 * 60 * 24 })
}
export function clearSessionCookie() {
  deleteCookie(SESSION_COOKIE, options)
}
export function readSessionToken() {
  return getCookie(SESSION_COOKIE) ?? null
}
```

| Attribute | Why |
|---|---|
| `HttpOnly` | XSS cannot read the session |
| `Secure` | HTTPS only; required by `__Host-` |
| `SameSite=Lax` | Blocks most cross-site POST CSRF; `Strict` for higher risk |
| `__Host-` | Binds to the exact origin; requires `Secure`, `Path=/`, no `Domain` |
| `Path=/` | Required by `__Host-` |
| `Max-Age` | Bounded lifetime, rotated on privilege change |

Set cookies with `setCookie` or `appendResponseHeader('set-cookie', ...)`. Do not use `setResponseHeader('Set-Cookie', ...)`: it replaces every cookie on the response.

## Session lookup

```ts
export const authMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const token = readSessionToken()
    const session = token ? await db.sessions.findValid(token) : null
    if (!session) throw new Error('Unauthorized')
    return next({ context: { session } })
  },
)
```

Attach it to every server function that touches private data.

## Login, logout, rotation

- Hash passwords with a memory-hard algorithm and verify with constant-time comparison.
- When the user does not exist, still perform a dummy hash verification so timing does not reveal account existence.
- Return an identical message for "user not found" and "wrong password".
- Revoke prior sessions and issue a fresh one on login, password change or role change (session fixation defense).
- Rate-limit login and reset per IP and per account.

## Password reset

Always return the same response regardless of whether the email exists, and do the same work in both branches. Do not vary status code, copy or timing.

## OAuth

Use a one-time random `state` and PKCE `code_verifier`/`code_challenge`. Store both in a short-lived signed, `HttpOnly` cookie. On callback: verify the signature, compare state, exchange the code with the verifier, then clear the cookie. Reject on any mismatch.

## Reading env

```ts
// Right: per request.
export function sign(payload: string) {
  return signWith(payload, process.env.SESSION_SECRET)
}
```

Module-scope reads can be inlined into the client bundle and are `undefined` on runtimes that inject env per request.

## Server routes vs server functions

Use a **server function** when the caller is your Start app and you want typed serialization.

Use a **server route** when the endpoint must be callable from outside the app, is a webhook, returns non-HTML or binary, or intentionally supports cross-origin requests.

```ts
// src/routes/api/webhook.ts
export const Route = createFileRoute('/api/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signature = request.headers.get('x-signature')
        const raw = await request.text()
        if (!verify(signature, raw)) return new Response('Forbidden', { status: 403 })
        return Response.json({ ok: true })
      },
    },
  },
})
```

Server routes get `request`, `params` and `context`. They do not inherit the same-origin CSRF assumption, so verify signatures, methods, origins and content types yourself. Return explicit status codes and never echo raw errors.

## Checklist

- Cookie flags and prefix are correct.
- Session is read from the cookie and looked up server-side.
- Login/reset resist enumeration and brute force.
- Privilege changes rotate the session.
- Server routes verify method, origin/signature and authorization.
- Authenticated responses are not publicly cached.
