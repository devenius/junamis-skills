---
name: medusa-api
description: "Design, implement and review the HTTP surface of a Medusa v2 application: custom API routes, middlewares, Zod request validation, Store vs Admin API conventions, authentication, API keys, RBAC and error contracts. Use when adding or changing an endpoint, protecting a route, configuring CORS, or working with publishable/secret keys, admin users, roles or permissions. Keeps routes thin and defers business logic to workflows."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: capability
---

# Medusa API

## Purpose and activation

Own the boundary between HTTP clients and Medusa's business logic. A route parses and validates input, authenticates and authorizes the caller, invokes a workflow, and maps the result or error to a stable response. It does not contain the business logic.

Activate when:

- You add or change an API route, its path parameters, method or response shape.
- You add middleware, CORS, body parsing or request validation.
- You protect a route, or work with sessions, bearer tokens, API keys or actor types.
- You configure roles, permissions or RBAC behavior for admin users.
- You define or change an error contract.
- You need to distinguish the Store API from the Admin API.

## When not to use

- **Workflow logic, events, subscribers or jobs.** Use `medusa-workflows`.
- **Data models, modules, links or migrations.** Use `medusa-modules`.
- **Admin dashboard widgets or pages.** Use `medusa-admin`.
- **Storefront SDK calls and caching.** Use `medusa-storefront`.
- **Generic REST or OpenAPI design.** Use `api-design-rest`; this skill covers Medusa's implementation.
- **Payment-provider webhook internals.** Use `payments-webhooks` together with `medusa-order-lifecycle`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `npx medusa -v`; Express major; Zod import path (v2.13.0 changed it) |
| Routes | `src/api/**/route.ts`, exported methods, path segments such as `[id]` |
| Middleware | `src/api/middlewares.ts`: matchers, methods, auth, validation, error handler |
| Surfaces | Which routes are under `/store`, `/admin`, `/auth` or a custom prefix |
| Authentication | Actor types, allowed methods, `AUTHENTICATE` exports, MFA settings |
| API keys | Publishable vs secret keys and where each is used |
| RBAC | Whether the RBAC module is installed; enterprise license status |
| CORS | `storeCors`, `adminCors`, `authCors`, and per-route `CORS` exports |
| Errors | `MedusaError` usage and any custom error handler |
| Acceptance | A request/response pair, an unauthorized case, and a validation failure |

## Workflow

1. **Name the resource and the actor.** Who calls it: anonymous shopper, logged-in customer, admin user, secret API key, or a custom actor type?
2. **Choose the surface.** Store API for customer-facing and public commerce; Admin API for back-office operations; a custom prefix only when neither fits.
3. **Write the route.** Export the HTTP method handlers from `route.ts`. Read path and query parameters, then call a workflow with `req.scope`.
4. **Validate input.** Define Zod schemas in a `validators.ts` and apply `validateAndTransformBody` or `validateAndTransformQuery` in `middlewares.ts`. Read `validatedBody` / `validatedQuery`, never the raw body.
5. **Authenticate.** Rely on the default protection of `/admin` and `/store/customers/me`, or add `authenticate(actor, methods)` for custom paths. Do not opt out of authentication to make a client work.
6. **Authorize.** Authentication is not authorization. For admin operations, check the actor's permissions or rely on the RBAC module's route checks; for customer data, scope by `auth_context.actor_id`.
7. **Map errors.** Throw `MedusaError` with the right type. Return a consistent error shape and the matching status.
8. **Configure CORS.** Set explicit origins per surface. Custom prefixes need the CORS middleware manually.
9. **Test.** Cover success, validation failure, unauthenticated, unauthorized and a downstream workflow failure.

### Store vs Admin at a glance

| Aspect | Store API (`/store`) | Admin API (`/admin`) |
|---|---|---|
| Audience | Storefront, customers, public catalog | Back-office users and integrations |
| Default auth | Public, except customer-specific routes | Required |
| Key | Publishable key plus sales-channel context | Secret API key via HTTP Basic, or a user session/bearer |
| Data scope | Customer-owned or published data | All merchant data |
| Risk | Over-exposure and cross-customer access | Privilege escalation and destructive actions |

### Error contract

Throw `MedusaError` from routes, middleware or workflows; the default handler turns it into a uniform response with `type`, `message` and sometimes `code`.

| Type | Status |
|---|---|
| `INVALID_DATA` | 400 |
| `NOT_ALLOWED` | 400 |
| `UNAUTHORIZED` | 401 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `DUPLICATE_ERROR` | 422 |
| `PAYMENT_AUTHORIZATION_ERROR` | 422 |
| `DB_ERROR`, `INVALID_ARGUMENT`, `UNEXPECTED_STATE` | 500 |

A `CONFLICT` message is replaced with a generic default to avoid leaking internals; use `NOT_ALLOWED` when the client needs the detail. Override the handler with `errorHandler` in `defineMiddlewares`, and reuse the framework's default `errorHandler()` when you only want to add logging or telemetry.

## Correctness, security and operations

- **Thin routes.** Validation, auth, one workflow call, one response mapping. Business rules live in workflows.
- **Validate at the edge.** Reject unknown fields, coerce query strings explicitly, and derive server-owned fields. Never trust the client for prices, ownership or status.
- **Authenticate and authorize separately.** A valid session does not mean the actor may touch this object. Check ownership or permission at the resource.
- **Keys are not interchangeable.** A publishable key is public and scoped to Store API use. A secret key is a credential for the Admin API, sent with HTTP Basic; sending it as a Bearer token returns 401.
- **RBAC is a licensed module.** When installed, policies are checked per resource-operation and a missing policy yields 403. When it is not installed, Medusa enforces no admin access control, so do not claim it does.
- **Do not disable auth to unblock a client.** Move the operation to the correct surface or add a properly scoped route.
- **CORS is a browser control, not authorization.** Set explicit origins and never treat CORS as access control.
- **Error contracts are stable.** Map `MedusaError` types deliberately; do not leak stack traces or database messages.
- **Version-dependent advice.** Express 5 matcher syntax, Zod import path and auth options changed across releases.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Logic in the route | The same rule is duplicated in a subscriber | Extract a workflow |
| Raw body used | Extra or forged fields reach the service | Use `validatedBody` with a strict schema |
| Auth disabled | Anyone can call an admin action | Restore `authenticate`; scope by actor |
| Auth without authorization | Customer A reads customer B's data | Filter by `auth_context.actor_id`; check permission |
| Wrong key type | 401 from the Admin API | Use a secret key with HTTP Basic, not a publishable/Bearer key |
| RBAC assumed | Every admin can do everything | Install/configure the licensed RBAC module or add explicit checks |
| Missing CORS on custom path | Browser requests fail while curl works | Apply the CORS middleware in `middlewares.ts` |
| Express 4 matcher | Startup throws | Use a `RegExp` or named wildcard |
| Middleware override assumed | The original middleware still runs | Replicate the route instead of trying to override |
| Wrong error type | A 500 instead of 400/404/409 | Throw the correct `MedusaError` type |

Recovery principle: close the access hole first (remove the permissive route or middleware), then repair the contract, then add tests.

## Verification and completion criteria

```bash
npx medusa -v
# plus the project's dev server, unit and integration tests
```

Task-specific evidence:

- A successful request and its response shape.
- A validation failure returning 400 with a field message.
- An unauthenticated request returning 401.
- An authenticated but unauthorized request returning 403.
- A secret key used with HTTP Basic succeeds on an admin route; the same key as Bearer fails.
- A customer cannot read another customer's record.
- A browser origin allowed by CORS succeeds and a disallowed origin is rejected.

Complete when the route is thin, the input is validated, authentication and authorization are both enforced, keys are used on the correct surface, the error contract is explicit, and each claim is backed by an observed request or test. Label unrun checks as unverified.

## Related first-party skills

- `medusa` for version and architecture discovery; `medusa-workflows` for the logic a route calls; `medusa-modules` for the services it resolves; `medusa-operations` for deployment and CORS/secrets configuration.
- `backend-http-api`, `api-design-rest`, `api-design-versioning` for HTTP and contract design.
- `authentication`, `authentication-authorization`, `authentication-sessions` for identity and policy.
- `security-web-security`, `security-secrets` for input handling, CORS and key storage.
- `database-transactions` when the workflow must be atomic.

## External recommendations

None specific to this capability. The family entry records the link-only `medusajs-agent-skills` reference, which declares no license and must not be copied. The first-party fallback is this skill plus the official Medusa documentation.

## Sources

Checked 2026-12-09:

- Medusa, *API Routes*: https://docs.medusajs.com/learn/fundamentals/api-routes
- Medusa, *Middlewares*: https://docs.medusajs.com/learn/fundamentals/api-routes/middlewares
- Medusa, *Protected Routes*: https://docs.medusajs.com/learn/fundamentals/api-routes/protected-routes
- Medusa, *Validation*: https://docs.medusajs.com/learn/fundamentals/api-routes/validation
- Medusa, *Errors*: https://docs.medusajs.com/learn/fundamentals/api-routes/errors
- Medusa, *CORS*: https://docs.medusajs.com/learn/fundamentals/api-routes/cors
- Medusa, *API Key Concepts*: https://docs.medusajs.com/resources/commerce-modules/api-key/concepts
- Medusa, *RBAC Concepts*: https://docs.medusajs.com/resources/enterprise/rbac/concepts
- Medusa, *Admin API*: https://docs.medusajs.com/api/admin
- Medusa, *Store API*: https://docs.medusajs.com/api/store

## Reference map

| File | Load when |
|---|---|
| [Routes and middleware](references/routes-and-middleware.md) | Creating routes, wiring middleware, validation, CORS or a custom error handler. |
| [Store and Admin APIs](references/store-admin-apis.md) | Choosing a surface, handling API keys, or scoping customer and merchant data. |
| [Auth and RBAC](references/auth-and-rbac.md) | Protecting routes, choosing actor types and methods, or configuring roles and permissions. |
| [Failure modes](references/failure-modes.md) | Diagnosing a 401/403, a validation gap, a CORS failure or an error-shape mismatch. |
| [Sources](references/sources.md) | Checking the exact page, version or date behind an API claim. |
