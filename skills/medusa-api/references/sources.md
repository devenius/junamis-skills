# API source register

## When to load this reference

Load when an API claim depends on an exact page, version or date, or when re-verifying before a review. Compiled 2026-12-09.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| Medusa, *API Routes* — <https://docs.medusajs.com/learn/fundamentals/api-routes> | Docs, 2026-12-09 | `src/api/**/route.ts`, method exports, request/response types | 2026-12-09 |
| Medusa, *Middlewares* — <https://docs.medusajs.com/learn/fundamentals/api-routes/middlewares> | Docs, 2026-12-09 | `defineMiddlewares`, matcher syntax, Express 5 since v2.23.0, ordering, no override | 2026-12-09 |
| Medusa, *Protected Routes* — <https://docs.medusajs.com/learn/fundamentals/api-routes/protected-routes> | Docs, 2026-12-09 | Default prefixes, `AUTHENTICATE=false`, `authenticate`, actor types, methods, options, `auth_context` | 2026-12-09 |
| Medusa, *Validation* — <https://docs.medusajs.com/learn/fundamentals/api-routes/validation> | Docs, 2026-12-09 | Zod, `validateAndTransformBody`/`Query`, `validatedBody`/`validatedQuery`, import path since v2.13.0 | 2026-12-09 |
| Medusa, *Errors* — <https://docs.medusajs.com/learn/fundamentals/api-routes/errors> | Docs, 2026-12-09 | `MedusaError` types, status mapping, response shape, custom handler | 2026-12-09 |
| Medusa, *CORS* — <https://docs.medusajs.com/learn/fundamentals/api-routes/cors> | Docs, 2026-12-09 | `storeCors`/`adminCors`, `CORS=false`, manual CORS for custom paths | 2026-12-09 |
| Medusa, *API Key Concepts* — <https://docs.medusajs.com/resources/commerce-modules/api-key/concepts> | Docs, 2026-12-09 | Publishable vs secret; Store vs Admin; HTTP Basic for secret keys; revocation | 2026-12-09 |
| Medusa, *RBAC Concepts* — <https://docs.medusajs.com/resources/enterprise/rbac/concepts> | Docs, 2026-12-09 | Enterprise license; policies, roles, assignments; 403; API-key actor; no enforcement without the module | 2026-12-09 |
| Medusa, *User Module* — <https://docs.medusajs.com/resources/commerce-modules/user> | Docs, 2026-12-09 | Admin users and creation workflows | 2026-12-09 |
| Medusa, *Admin API reference* — <https://docs.medusajs.com/api/admin> | Docs, 2026-12-09 | Admin surface and authentication | 2026-12-09 |
| Medusa, *Store API reference* — <https://docs.medusajs.com/api/store> | Docs, 2026-12-09 | Store surface and authentication | 2026-12-09 |
| Medusa, *Application Configuration* — <https://docs.medusajs.com/learn/configurations/medusa-config> | Docs, 2026-12-09 | CORS, JWT and cookie secrets, restricted fields | 2026-12-09 |
| npm registry, `@medusajs/medusa` latest — <https://registry.npmjs.org/@medusajs/medusa/latest> | 2.23.2 on 2026-12-09 | Version and Express 5 dependency | 2026-12-09 |

## Version notes

- **Express 5:** from v2.23.0. Matcher syntax differs from Express 4.
- **Zod:** import from `@medusajs/framework/zod` since v2.13.0.
- **MFA default:** `requireMfa` defaults to true for authenticated routes since v2.20.0.
- **RBAC:** enterprise-licensed. Its presence and behavior differ by project and plan; do not assume it is installed.
- **Docs vs package:** trust `npx medusa -v`.

## Re-verification checklist

- [ ] The claim matches the installed version.
- [ ] The page was opened during this review.
- [ ] The surface (`/store`, `/admin`, custom) is stated.
- [ ] The credential type is stated without exposing a secret.
- [ ] Authentication and authorization are not conflated.
- [ ] No external skill content was copied.
