---
name: tanstack-start-server
description: "Use for the server side of a TanStack Start app: writing or reviewing server functions, validating their input, authorizing private data, controlling serialization, composing request and function middleware, reading request context, setting cookies and sessions, or deciding between a server function and a server route. Owns server-only logic and the trust boundary; leaves file routes and loaders to tanstack-start-routing and SSR/hydration to tanstack-start-rendering."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tanstack-start
  category: full-stack
  kind: capability
---

# TanStack Start server

## Purpose and activation

Build and review the server boundary of a TanStack Start application: server functions created with `createServerFn`, their validators and handlers, the middleware chain, request context, cookies and sessions, and server routes for external HTTP endpoints. The default client/server boundary is a network boundary even when the call looks like a local function.

The outcome is server code where every private read or write is authorized at the endpoint, every input is validated, every output is a deliberate serializable DTO, cookies are hardened, and the choice between a server function and a server route is justified.

Activate when:

- adding or reviewing a `createServerFn` or its `.validator`/`.handler`;
- composing middleware, reading context, or configuring `src/start.ts`;
- handling cookies, sessions, login/logout or CSRF;
- writing a server route with `server.handlers`;
- deciding whether logic belongs in a server function or an API endpoint;
- debugging serialization errors, cross-origin rejection or leaked fields.

For route structure and loaders load `tanstack-start-routing`; for SSR and hydration load `tanstack-start-rendering`; for cross-cutting design load `tanstack-start`.

## When not to use

- Route tree, params, search or navigation is the subject: use `tanstack-start-routing`.
- Rendering mode, hydration or streaming is the subject: use `tanstack-start-rendering`.
- Vendor-neutral API design, validation strategy or transactions dominate: use `backend`, `backend-validation`, `authentication-authorization` or `database-transactions`.
- Secret storage and rotation policy is the subject: use `security-secrets`.
- Deployment, runtime or infrastructure is the subject: use `devops*`.
- Pure React state or component mechanics: use `react-*`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Resolved `@tanstack/react-start`, `@tanstack/react-router`, `@tanstack/start-server-core`. Check the server core against the patched floor for CVE-2026-102989. |
| Server functions | Files matching `*.functions.ts`, `*.server.ts`, every `createServerFn` and its `.validator`, `.middleware`, `.handler`, method and `strict` option. |
| Middleware | `createMiddleware` definitions, request vs function type, the dependency chain, `src/start.ts` global `requestMiddleware` and `functionMiddleware`. |
| CSRF | Whether `src/start.ts` exists and includes `createCsrfMiddleware`, or whether the automatic default applies. |
| Sessions | Cookie helpers, session storage, login/logout, rotation, password hashing, rate limiting. |
| Server routes | Files with `server.handlers`, their HTTP methods, params, middleware and whether they are public or cross-origin. |
| Serialization | Values crossing the boundary: database rows, class instances, dates, `FormData`, `Response`. |
| Data access | Database client, query layer, transaction helpers, and where authorization data lives. |
| Runtime | Node or edge runtime, environment variable access pattern, and any runtime-specific API. |
| Conventions | Naming, server-only import boundaries, error and redirect patterns, nearest two or three functions. |
| Acceptance | The endpoint behavior and its evidence: an authorization test, a validation test, a cookie check. |

If the Start version or server entry configuration cannot be established, stop before changing middleware or CSRF behavior.

## Workflow

1. **State the endpoint contract.** Who calls it, what it reads or writes, who may do so, and what it returns. Write the authorization rule in one sentence.
2. **Choose the primitive.** Use a server function for callers inside the Start app; use a server route for external callers, webhooks, non-HTML responses, or intentionally cross-origin APIs.
3. **Validate input.** Use `.validator` with a schema or a typed parse. Treat every field as untrusted, including IDs and "hidden" fields. Shape validation is not authorization.
4. **Authorize at the endpoint.** Read the session from a server-trusted source (cookie plus lookup), verify the principal may act on the specific resource, and throw before touching data. Attach `authMiddleware` to every protected function.
5. **Keep the session server-side.** Use `httpOnly`, `secure`, `sameSite`, a `__Host-` prefix where possible, bounded lifetime and rotation on privilege change.
6. **Handle serialization.** Return a minimal DTO. Keep strict mode unless there is a documented reason; `strict: false` only relaxes TypeScript checks, not runtime behavior.
7. **Handle errors, redirects and not-found.** Throw `redirect()` and `notFound()` deliberately; do not leak stack traces or internal messages to the client.
8. **Set response metadata.** Use `setResponseHeader(s)` and `setResponseStatus` correctly; never cache authenticated data publicly.
9. **Verify.** Run the type check, an authorization test for a forbidden request, a validation test, and a cookie/CSRF check. Record what was not run.

## Correctness, security and operations

- **The endpoint is the trust boundary.** A `beforeLoad` guard improves route UX but does not protect data. Server functions and routes are reachable independently of the UI that calls them.
- **Same-origin RPC.** Server functions expect same-origin browser requests validated with `Sec-Fetch-Site`, `Origin` or `Referer`. Keep CSRF middleware when you add `src/start.ts`; Start installs it automatically otherwise.
- **Client-supplied context is untrusted.** `sendContext` is type-safe but not runtime-validated. Validate shape and authorization server-side; never derive the session from it.
- **Validate then authorize.** A well-formed UUID is not an authorized resource. Check membership or ownership for every ID used as a filter.
- **Serialization is a disclosure surface.** Return only client-needed fields. Dates, class instances and huge rows cross the boundary; some break, and all are visible.
- **Cache by identity.** `public` on a response that reads a session or auth header can replay one user's data to another. Use `private`/`no-store` and `Vary`.
- **Module-scope environment reads are wrong.** On edge runtimes env arrives per request, and module-scope secrets can be inlined into the client bundle. Read per request.
- **Rate-limit credential endpoints.** Login and reset need per-IP and per-account limits and constant-time responses to avoid enumeration.
- **Patch advisories.** CVE-2026-102989 was a critical reflected XSS in server-function response handling; confirm the resolved server core version and redeploy after upgrading.
- **Server routes are public.** They do not get the same-origin assumptions automatically; apply their own auth, CSRF, method and content-type checks.

Version-dependent advice: middleware types, `createCsrfMiddleware` options, `strict` serialization options, cookie helpers and server route handler shapes depend on the installed 1.x versions. Confirm them against the resolved package.

## Mutation safety

- Wrap multi-step writes in a transaction owned by the data layer; a server function is not a transaction boundary.
- Make retryable mutations idempotent with a client key or a natural unique constraint.
- Re-check authorization inside the transaction when the decision depends on the row being changed.
- Return the new state or a stable identifier, not the whole updated row.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Private data returned without a session check | Add `authMiddleware` or an in-handler authorization check; add a negative test |
| Hidden UI treated as authorization | Move the decision into the server function; UI may still hide, but as UX only |
| Cross-tenant access via a valid ID | Verify membership of the resource, not just shape |
| Serialization type error | Return a plain DTO; drop functions, class instances and server-only fields |
| Cross-site request accepted | Restore CSRF middleware or origin checks in `src/start.ts` |
| Session cookie readable by JS | Set `httpOnly`, `secure`, `sameSite`, `__Host-` where possible |
| Public cache on a session response | Use `private`/`no-store`; add `Vary` |
| Env undefined at runtime | Read `process.env` inside the handler, not at module scope |
| Vulnerable server core | Upgrade Start packages, confirm the resolved server core, rebuild and redeploy |
| Blocked by unknown version or missing runtime | Report `blocked` with evidence; do not guess middleware behavior |

## Verification and completion criteria

```bash
pnpm exec tsc --noEmit     # server function, middleware and context types
pnpm test                 # handler, auth, validation and cookie tests
pnpm build                # client/server bundle split
```

Task-specific evidence: a test calling the endpoint without a session and expecting rejection; a test with a valid session but a foreign resource ID expecting rejection; a validation test for malformed input; a check that the client payload omits internal fields; a cookie attribute assertion. For server routes, a request with a wrong method, origin or content type.

Complete when:

- the endpoint contract and authorization rule are written down;
- the primitive choice (server function vs server route) is justified;
- input is validated and the specific resource is authorized;
- the returned DTO is minimal and serializable;
- cookie flags, CSRF and cache headers are correct;
- the resolved server core version was checked against known advisories;
- checks ran and their results are reported;
- unverified assumptions and residual risk are listed.

## Related first-party skills

- `tanstack-start` — family entry for discovery and cross-cutting design.
- `tanstack-start-routing` — route structure, loaders and `beforeLoad` context.
- `tanstack-start-rendering` — SSR, hydration and client-only boundaries.
- `backend`, `backend-validation` — vendor-neutral API and validation design.
- `authentication-authorization` — authorization models and session strategy.
- `security-secrets` — secret handling and rotation.
- `database-transactions` — transactional boundaries around mutations.
- `react` and `react-*` — client consumption with `useServerFn` and hooks.
- `typescript` — inference for validators, context and middleware.
- `testing` — test strategy and fixtures.
- `devops*` when the runtime or deployment is the real constraint.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies specifically to TanStack Start server work. Use official TanStack documentation and first-party guidance.

## Sources

Opened 2026-12-08; versions and caveats are recorded in `references/sources.md`.

- TanStack Start documentation, "Server Functions", "Middleware", "Server Routes" and "Authentication Server Primitives".
- TanStack Start documentation, "Overview".
- TanStack blog, "TanStack Start security update: CVE-2026-102989".
- npm registry metadata for `@tanstack/react-start` and `@tanstack/react-router`.
- The project's installed versions and lockfile are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Server functions](references/server-functions.md) | Writing or reviewing `createServerFn`, validators, serialization, errors and response metadata |
| [Middleware and context](references/middleware-and-context.md) | Composing middleware, passing context, configuring `src/start.ts` or CSRF |
| [Sessions and API routes](references/sessions-and-api-routes.md) | Cookies, sessions, authorization patterns and when to use a server route |
| [Failure modes](references/failure-modes.md) | A server-boundary failure needs a cause and recovery |
| [Sources](references/sources.md) | Verifying which Start page or version supports a claim |
