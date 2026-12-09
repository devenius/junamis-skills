# API failure modes

## When to load this reference

Load when a Medusa endpoint returns the wrong status, a request is unexpectedly allowed or denied, validation is bypassed, CORS blocks a browser, or the error shape is inconsistent.

## Authentication and authorization

| Failure | Detection | Recovery |
|---|---|---|
| Public admin route | A request without credentials succeeds on `/admin/...` | Remove `AUTHENTICATE = false`; add `authenticate` |
| Authentication without authorization | A customer reads another customer's record by ID | Filter by `auth_context.actor_id`; verify ownership |
| RBAC assumed | Every admin user can perform a destructive action | Check whether the licensed RBAC module is installed; add explicit checks |
| Wrong actor type | Admin route rejects a valid actor, or accepts the wrong one | Match `user`, `customer` or custom type in `authenticate` |
| Missing MFA consideration | A route behaves differently for MFA-enabled users | Set `requireMfa` deliberately |
| `auth_context` misread | Guest treated as having sent invalid credentials | Add an explicit invalid-credential check after `allowUnauthenticated` |

## API keys

| Failure | Detection | Recovery |
|---|---|---|
| Secret key as Bearer | 401 on an admin route | Send it with HTTP Basic |
| Publishable key on admin route | 401 or unexpected scope | Use a secret key or user session |
| Secret key in a storefront | Key appears in a browser bundle | Revoke it, rotate, move the call server-side |
| Sales channel wrong | Store returns no products or wrong prices | Associate the publishable key with the intended sales channel |

## Validation

| Failure | Detection | Recovery |
|---|---|---|
| Raw body used | Unknown fields reach the service | Use `validatedBody` with a strict schema |
| Query types not coerced | Numbers arrive as strings | Use `z.preprocess` or coercion |
| Validation middleware not matched | Invalid input returns 500 or succeeds | Fix the matcher/method in `middlewares.ts` |
| Over-posting | Client sets price, status or owner | Derive server-owned fields; allow-list writable ones |
| Wrong Zod import | Module not found on older/newer versions | `@medusajs/framework/zod` since v2.13.0, otherwise `zod` |

## Routing and middleware

| Failure | Detection | Recovery |
|---|---|---|
| Matcher too broad or narrow | Middleware runs on unexpected routes or not at all | Tighten the matcher; remember trailing-slash behavior |
| Express 4 pattern on Express 5 | Startup error | Use `RegExp` or `{*splat}` |
| Override assumed | Core middleware still runs | Replicate the route |
| `next()` not called | Request hangs | Call `next()` in every middleware path |
| Handler throws an untyped error | 500 with an unknown shape | Throw `MedusaError` |

## CORS

| Failure | Detection | Recovery |
|---|---|---|
| No CORS on custom prefix | Browser blocked, curl works | Apply the CORS middleware manually |
| Wildcard with credentials | Browser rejects the response | Use explicit origins |
| CORS treated as security | A non-browser client bypasses it | Authenticate and authorize server-side |
| Wrong surface origin | Store origin rejected by admin CORS | Configure `storeCors`, `adminCors`, `authCors` separately |

## Errors

| Failure | Detection | Recovery |
|---|---|---|
| Wrong type | 500 instead of 400/404/409 | Use the matching `MedusaError` type |
| Internal detail leaked | Stack trace or SQL in the response | Return a safe message; log details server-side |
| Conflict message wanted | Client sees the generic 409 message | Use `NOT_ALLOWED` (400) if the detail must reach the client |
| Custom handler swallows errors | Failures return 200 | Reuse the framework `errorHandler()` after logging |

## Reporting

Report the request, credentials type (never the secret), status, response body, installed version and what was not verified. Do not claim a security fix without a test that the unauthorized case now fails.
