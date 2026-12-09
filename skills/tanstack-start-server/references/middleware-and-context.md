# Middleware and context

Middleware composes logic around server functions and server routes (including SSR requests). Two types exist.

## Request vs function middleware

| Feature | Request middleware | Function middleware |
|---|---|---|
| Scope | All server requests | Server functions only |
| Methods | `.server()` | `.client()`, `.validator()`, `.server()` |
| Input validation | no | yes |
| Client-side logic | no | yes |
| Can depend on | request middleware | request and function middleware |

Request middleware cannot depend on function middleware.

## The chain

```tsx
import { createMiddleware } from '@tanstack/react-start'

const logging = createMiddleware().server(async ({ next }) => {
  const start = Date.now()
  const result = await next()
  console.log('ms', Date.now() - start)
  return result
})

const auth = createMiddleware()
  .middleware([logging])
  .server(async ({ next, request }) => {
    const session = await getSession(request.headers)
    if (!session) throw new Error('Unauthorized')
    return next({ context: { session } })
  })
```

Call `next()` to continue. Not calling it short-circuits. `next({ context })` merges into the downstream context.

## Function middleware

```tsx
const workspace = createMiddleware({ type: 'function' })
  .validator(zodValidator(z.object({ workspaceId: z.string().uuid() })))
  .server(async ({ next, data, context }) => {
    const member = await db.memberships.find({
      userId: context.session.userId,
      workspaceId: data.workspaceId,
    })
    if (!member) throw new Error('Forbidden')
    return next({ context: { workspaceId: data.workspaceId } })
  })
```

The `.validator` runs before the function and nested middleware. Use it for shape; use the server body for authorization.

## Client context

Client context is not sent to the server by default. `next({ sendContext })` explicitly transmits selected values, which are then merged into the server context. They are type-safe but not runtime-validated.

Rules:

- Validate any client-sent context on the server.
- Never derive the session from `sendContext`; load it from a cookie plus a server-side lookup.
- Treat an ID from the client as a request, not a permission.

## Server to client context

`next({ sendContext })` in a server middleware sends values back to nested client middleware, available on the result of `next()` in `.client()`.

## Global middleware

`src/start.ts` configures app-wide behavior:

```tsx
import { createStart, createCsrfMiddleware } from '@tanstack/react-start'

export const startInstance = createStart(() => ({
  requestMiddleware: [createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' })],
  functionMiddleware: [auditMiddleware],
}))
```

- `requestMiddleware` runs before every request: server routes, SSR and server functions.
- `functionMiddleware` runs for every server function.

Order is dependency-first: global middleware, then the function's chain.

## CSRF

Server functions are same-origin RPC. If the app has no `src/start.ts`, Start installs CSRF middleware automatically. If you add `src/start.ts`, add `createCsrfMiddleware` yourself. It checks `Sec-Fetch-Site`, `Origin` or `Referer` and rejects unprovable requests. Requests without those headers are rejected by default; opt out only with another guaranteed layer.

## Environment shaking

On the client build, `.server()` bodies and validator code are removed. Keep secrets and database imports inside server code, and do not rely on client middleware to enforce anything.

## Checklist

- Middleware type matches the scope.
- The chain calls `next()` on every success path.
- Context passed to the server is validated and never trusted as identity.
- Session comes from a server-trusted source.
- Global CSRF is present when `src/start.ts` exists.
- Authorization is attached to the endpoint, not only the route.
