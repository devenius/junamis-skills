# Authorization boundaries in Next.js

## When to load this reference

Load when deciding which Next.js entry point may perform an authorization check, when a redirect appears to protect a route but a direct call still succeeds, when a layout or parallel slot renders protected content, or when designing the server-only DAL. Use it with the main skill's placement table; it supplies the reasoning and test matrix.

## The request-path map

A URL can be reached through several paths. Map each before choosing where to check.

| Path | What runs | Can it bypass a page check? |
|---|---|---|
| Initial document request | Proxy, layout, page, Server Components | No, if the page checks its own data |
| Client-side navigation | Layout persists; target page and slots render | Yes: a layout check may not re-run |
| Server Function call | A POST to the route where the action is used | Yes: the action is a public endpoint |
| Route Handler call | The handler's exported method | Yes: it is a public endpoint |
| Prefetch request | Proxy and route rendering | Yes, if the proxy treats prefetch differently |
| Static route build | Data fetched at build time | Yes: no request session exists at build time |
| Pages Router API route | Handler method | Yes unless the handler checks |

A protected UI is not a protected operation: the server must decide at every path that reads or mutates the resource.

## Responsibility matrix

| Boundary | May do | Must not be trusted for |
|---|---|---|
| `proxy.ts` / `middleware.ts` | Read a cookie, redirect unauthenticated users, gate a static route, normalise a host or locale | Role checks backed by a database, ownership, tenant membership, mutation authorization |
| Root or nested layout | Compose the shell, fetch display data, render navigation | Gating child segments or parallel slots; re-running on every navigation |
| Page / Server Component | Verify session for rendering, choose a DTO, redirect to login | Authorizing an action or handler; protecting other routes |
| Server Function (`"use server"`) | Re-resolve caller, validate input, check role/ownership/tenant, mutate | Being private because it is not imported in the UI |
| Route Handler (`route.ts`) | Authenticate, authorize, validate, choose status codes | Being covered by proxy for every method and path |
| Data Access Layer | Centralize session verification, queries and authorization; return DTOs | Replacing a check in a caller that bypasses it |
| Client Component | Hide controls, show errors, collect input | Any authorization decision or secret |

## Proxy and middleware are optimistic

Proxy runs before rendering, on every matched request. It is a good place to redirect a user with no session cookie away from `/dashboard`, or to protect a fully static route that shares data between users. It is a poor place for a database lookup: it runs on prefetches, sits on the hot path and may be skipped by a matcher.

The documentation is explicit that proxy should be only one line of defence. A matcher that excludes a path also excludes Server Function calls on that path, because a Server Function is a POST to the route where it is used. Moving an action to another route can silently remove coverage. Treat every proxy redirect as a user-experience optimisation and verify the corresponding data/action check separately.

Use the following test to decide whether a rule belongs in proxy:

1. Does the rule need only the request URL, host, headers or a cookie?
2. Is a false negative acceptable because a later server check will still deny the operation?
3. Is a false positive acceptable (for example, a redirect loop) and testable?

If the rule needs a database row, a role hierarchy or tenant membership, it belongs in the DAL, not in proxy.

## Layouts do not gate children

Layouts persist across client-side navigation and do not re-render on every route change. A layout that returns `null` for a non-admin does not stop the child page, a parallel slot or the RSC payload from being produced. The Next.js authentication guide calls this out directly and recommends doing checks close to the data or the conditionally rendered component.

Practical rules:

- Check the page or the data function that actually reads the protected record.
- Check each parallel slot independently; a slot has its own `page`/`default` and can render without the layout's permission branch.
- Do not put a session `await` at the top of a layout unless the whole segment must block; push it into a component inside `<Suspense>` so the shell can stream.
- A redirect in a layout is a convenience, not an authorization gate.

## DAL shape

Aim for one server-only module with a small, auditable surface:

```ts
import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'

export const verifySession = cache(async () => {
  const token = (await cookies()).get('__Host-session')?.value
  const session = await verifyToken(token) // fail closed
  if (!session) return null
  return session
})

export async function requireUser() {
  const session = await verifySession()
  if (!session) throw new UnauthorizedError()
  return loadUser(session.userId)
}

export async function requireMembership(tenantId: string) {
  const user = await requireUser()
  const member = await findMembership(user.id, tenantId)
  if (!member) throw new ForbiddenError()
  return { user, member }
}
```

Rules that matter more than the exact names:

- `import 'server-only'` prevents a client import from compiling.
- Every exported data function that touches protected data calls a `require*` check itself, rather than trusting its caller.
- Load the principal from the database when roles, membership or account status can change. A role in a signed cookie is a hint, not a final decision.
- Return DTOs with explicit columns. Do not return a full user, invoice or tenant record to the client.
- Wrap only reads in React `cache`; a mutation must not assume the wrapped value is fresh across requests.
- Map "not found" and "not yours" deliberately. For cross-tenant object ids, `404` often leaks less than `403`.

## Server Functions

A Server Function is a POST endpoint, reachable directly even if no UI imports it. Next.js generates an encrypted action id and removes unused actions, but the documentation still says to treat actions as public endpoints and verify authentication and authorization inside each one.

Order:

1. Re-resolve the session inside the action (or call a DAL function that does).
2. Parse and validate the input, including ids and tenant ids.
3. Load the target record and check ownership or membership.
4. Perform the mutation.
5. Revalidate or update the affected cache.
6. Return only the fields the UI needs.

Do not rely on the rendering page, a hidden input, a captured user id or a client-supplied `userId`. Closures are encrypted but still client-controlled; validate them.

## Route Handlers

Route Handlers are ordinary HTTP endpoints. Each exported method needs its own check; a `GET` check does not protect `POST`, `PATCH` or `DELETE`. Return `401` for no session and `403` for an authenticated caller without permission, unless a `404` is intentionally used to avoid revealing a resource. Apply CORS deliberately; it is not an authorization mechanism.

## Static routes and shared data

A static route is built without a request or cookie, so a page-level session check cannot protect shared content. Use proxy only for the coarse redirect; keep sensitive reads request-time in the DAL, or make the route dynamic.

## Test matrix

| Test | Expected |
|---|---|
| Anonymous document request to a protected page | Redirect or `401`, no protected data in the RSC payload |
| Authenticated wrong-role page request | `403`, safe page or redirect; no privileged DTO |
| Direct Server Function POST with no session | Rejected before mutation |
| Direct Server Function POST with another user's record id | `403`/`404`, no mutation |
| Direct Route Handler request with no/expired session | `401`, no data |
| Parallel slot rendered for a non-member | Slot's own check denies; no leaked data |
| Client-side navigation after role removal | Next data read denies; no stale privileged content |

## Sources

- Next.js, "How to implement authentication in Next.js" (optimistic checks, DAL, layouts, Server Actions, Route Handlers), last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js, "How to think about data security in Next.js", last updated 2026-11-11. https://nextjs.org/docs/app/guides/data-security — accessed 2026-12-07.
- Next.js, "proxy.js" (execution order and Server Function coverage), last updated 2026-12-01. https://nextjs.org/docs/app/api-reference/file-conventions/proxy — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (proxy rename and async APIs), last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- OWASP, "Insecure Direct Object Reference Prevention Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
