---
name: laravel-security
description: "Use when a Laravel endpoint's trust boundary needs work: closing an IDOR, designing policies and gates, moving validation into FormRequests, locking down mass assignment, reviewing Sanctum or Passport session versus token auth, hardening sessions and CSRF, hashing passwords, accepting file uploads safely, signing URLs, adding rate limits and security headers, or auditing APP_DEBUG and APP_KEY exposure. Discovers the installed Laravel, PHP, Sanctum and Passport versions first, and proves denial with tests rather than middleware presence."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: laravel
  category: backend
  kind: capability
---

# Laravel security

## Purpose and activation

Own application-level authorization and request safety in Laravel: who may do what to which object, what input is trusted, and how identity is carried. The outcome is a deny-by-default endpoint: the right ability is checked for the right resource, untrusted input is validated before use, and session/CSRF/token behavior is verified for allowed and denied paths.

Activate when:

- "users can edit any invoice by changing the ID" or another object-level authorization bug is reported;
- a policy or gate is being designed, and admin or tenant scope must be expressed correctly;
- a controller accepts `$request->all()` or a model has `$guarded = []`;
- login, logout, password change or session expiry behaves unpredictably behind a proxy;
- the app mixes Sanctum or Passport and it is unclear which guard protects which route;
- files are uploaded and then served back, or private downloads need a signed URL;
- a login or API route needs throttling, or security headers are missing;
- `APP_DEBUG` or `APP_KEY` handling is in question before a release.

Version anchor, verified 2026-12-08: Laravel 13.x is current (released 2026-03-17, requires PHP 8.3, supports 8.3–8.5). Laravel Sanctum was 4.5.0 and Laravel Passport 13.12.0, both released 2026-11-17. Laravel 13 formalized request-forgery protection as `PreventRequestForgery` with origin-aware verification. These are orientation points; read the project's `composer.lock`.

## When not to use

| Concern | Use instead |
|---|---|
| Eloquent modeling, migrations, transactions, N+1 | `laravel-data` |
| Routing, controllers, middleware registration, container | `laravel-architecture` |
| Blade, Inertia, assets, deployment | `laravel-frontend-deploy` |
| Queues, events, mail, scheduled jobs | `laravel-background` |
| Broad Laravel review of an unfamiliar app | `laravel` (family entry) |
| Protocol-level OIDC/OAuth2 design, or generic session theory | `authentication-oauth-oidc`, `authentication-sessions` |
| Cross-framework authorization design | `authentication-authorization` |
| Secret storage and rotation | `security-secrets` |
| Encryption primitives and key management | `security` |
| PHP language mechanics | `php` (planned) |

## Project discovery

Record evidence before changing an auth path.

| Area | Evidence to collect |
|---|---|
| Framework and packages | `php artisan --version`, Laravel, Sanctum, Passport and PHP versions from `composer.lock` |
| Guards and providers | `config/auth.php`: guards, providers, password brokers, default guard; which guard each route uses |
| Route surface | `php artisan route:list` with middleware; mark public, authenticated and admin routes; every route with an ID |
| Policy registration | `app/Policies`, `AuthServiceProvider` or `Gate::policy`, `Gate::before`, `authorizeResource`, `can` middleware |
| Input path | Controllers and FormRequests: `$request->all()` vs `validated()`, rules, `authorize()` methods, custom rules |
| Mass assignment | `$fillable`/`$guarded` per model, DTO mapping, fields the client can set |
| Session and cookies | `config/session.php` driver, `http_only`, `secure`, `same_site`, `domain`, lifetime, encryption; proxy and trusted-host config |
| CSRF | Middleware stack in `bootstrap/app.php`, exclusions, whether API routes use cookie auth |
| Tokens | Sanctum `statefulApi()`, token abilities, expiration; Passport clients, scopes, keys, token lifetimes |
| Passwords | Hashing driver and options, reset flow, `password` validation rules, rehash on login |
| Uploads and downloads | Where files are stored, how they are served, validation rules, signed routes |
| Headers and limits | Existing rate limiters, throttled routes, HSTS/CSP/frame/referrer policies, cookie flags |
| Acceptance | A two-user test, a forged-CSRF test, a token-scope test, an upload rejection test |

If the guard, policy registration or session driver cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **Inventory the attack surface.** List routes and middleware; mark public, authenticated and admin actions; flag every action that takes an ID or an owner.
2. **Map identity and session.** Record the guard actually used, how the session or token is issued, cookie flags, proxy/trusted-host settings and the logout path.
3. **Define one ability per action.** Write "who may do what to which object" in plain language, then implement it in a policy or gate and enforce it in the controller, FormRequest or `can` middleware.
4. **Harden input and assignment.** Move rules into a FormRequest, reject unknown or privileged keys, map validated data into the model or a DTO, and never pass `$request->all()`.
5. **Choose the auth mechanism.** Session cookies for first-party browser apps, Sanctum tokens for first-party mobile/API clients, Passport when a real OAuth2 authorization server is required (see the table below).
6. **Verify session and CSRF.** Exercise login, logout, password change, expiry and a forged or missing CSRF token; confirm regeneration and cookie flags.
7. **Constrain uploads and downloads.** Validate type, size and content; store outside the web root; serve through an authorized controller or a signed URL.
8. **Add limits and headers.** Named rate limiters on login and sensitive endpoints; HSTS/CSP/frame/referrer policy at the proxy or a reviewed middleware.
9. **Test allowed and denied.** For owner, other user, admin, tenant mismatch and guest: assert the status and that the database is unchanged.
10. **Report.** State the guards, policies, validation boundary and settings changed, the denial evidence and any residual risk such as an unpolicied legacy route.

### Authentication mechanism

| Need | Use | Why |
|---|---|---|
| First-party SPA on the same top-level domain | Sanctum SPA cookie auth (`statefulApi`) | Session + CSRF, no token in JS storage |
| Mobile or third-party token for your own API | Sanctum personal access tokens | Simple, hashed, revocable |
| Third-party apps, OAuth2 grants, scopes | Passport | Full OAuth2 server |
| Simple server-rendered web login | Standard session guard | Built-in, with CSRF |

Do not use API tokens to authenticate your own first-party SPA; use Sanctum's session features. CSRF protects cookie-authenticated routes; a bearer-token route has no ambient cookie and needs its own protections.

### Authorization rules

- Deny by default: a missing policy method must not mean allow.
- Authorize the *resource*: `$this->authorize('update', $invoice)`, not only "is logged in".
- Prefer `404` over `403` when the existence of a record is itself sensitive.
- `Gate::before` for a super-admin is powerful; scope it and test it, or it silently bypasses every policy.
- Do not rely on `Auth::check()` alone, and do not hide a button as the only check.

## Correctness, security and operations

- **Mass assignment.** `$fillable` for user-settable fields, `$request->validated()`, server-owned privilege fields (`is_admin`, `tenant_id`, `status`), and `Model::preventSilentlyDiscardingAttributes()` in tests.
- **Validation.** FormRequest `authorize()` plus `rules()`; `Rule::unique`/`exists`, nested array rules, `sometimes`, `required_if`, `prohibited` for fields a client must never send, and `password` rules for credentials.
- **CSRF.** Keep the web middleware on cookie-session routes. Exclusions must be narrow and limited to token-authenticated endpoints such as webhooks, with an origin/signature check. Verify the exact exclusion API for the installed major.
- **Sessions.** `http_only=true`, `secure=true` under HTTPS, an explicit `same_site`, a domain matching the app, regeneration on login and invalidation plus token regeneration on logout and password change.
- **Passwords.** `Hash::make`/`Hash::check` through the configured driver; never store or log plaintext; rehash when the driver's parameters change; rate-limit and use the password broker for reset.
- **Tokens.** Sanctum tokens are hashed at rest; set an expiry, least-privilege abilities and revocation on logout/device loss. Passport keys and client secrets are secrets; guard the OAuth routes.
- **Uploads.** Validate MIME by content (`mimes`, `max`, image `dimensions`), generate the stored name, keep files outside the public root, and serve with an authorization check and a safe `Content-Type`/`Content-Disposition`.
- **Signed URLs.** Use `URL::temporarySignedRoute`/`signedRoute` for private downloads and email links; validate with the `signed` middleware or `hasValidSignature()`; keep the lifetime short and the payload free of secrets.
- **Rate limiting.** Named limiters keyed by user, IP or credential; throttle login, password reset, token issuance and expensive endpoints; return `Retry-After`.
- **Headers and exposure.** `APP_DEBUG=false`, a valid `APP_KEY`, trusted hosts and proxies, HSTS at the edge, a CSP, frame-ancestors, `X-Content-Type-Options` and a referrer policy. Rotating `APP_KEY` invalidates encrypted data and sessions.
- **Version-dependent advice.** Middleware class names, the CSRF exclusion API, Sanctum/Passport guards and password defaults change between majors. Name the installed version.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| IDOR / missing ownership | Two-user test: other user succeeds | Add a resource policy check; scope the query; test again |
| Policy only checks login | Policy method ignores the object | Check ownership/tenant; assert 403 or 404 |
| Mass-assignment escalation | Diff request keys against persisted columns | Explicit `$fillable`, validated input, DTO, regression test |
| Privilege via tenant field | Client sets `tenant_id`/`is_admin` | Server-owned fields; ignore/`prohibited` |
| Session fixation | Session ID unchanged after login | `regenerate()` on login; invalidate on logout |
| Weak cookie flags | Cookie trace shows `secure`/`http_only` off | Fix `config/session.php` per environment and test |
| CSRF disabled too broadly | Exclusion covers a browser route | Narrow to token routes; add origin/signature check |
| Cross-tenant binding | Implicit binding resolves before the policy | Scope the binding or check tenant in the policy |
| Stored XSS via upload | An HTML/SVG file served inline | Validate content, force a safe disposition, serve from a separate origin |
| Debug leak | Stack trace or env value in a response | Force `APP_DEBUG=false`; test the 500 page |
| Token never expires | Long-lived token in a shared client | Set expiry, abilities and revocation |

Recovery: stop the leaking path (disable the route or the upload), protect sessions (rotate credentials, invalidate tokens), preserve logs, then fix the boundary. Changing auth or session config can log out every user or lock out administrators: stage it, test rollback and get explicit approval before production.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
php artisan --version
php artisan route:list --columns=method,uri,name,middleware
php artisan test --filter=Authorization
php artisan about
```

Add task-specific evidence:

- a feature test per action for owner, other user, admin, wrong tenant and guest, asserting status *and* unchanged rows;
- a forged/missing CSRF token test returning 419 on a cookie-session route;
- a mass-assignment test that posts `is_admin`/`tenant_id` and asserts it is not persisted;
- a token test for ability allowed/denied and after revocation;
- an upload test for an allowed file and a rejected executable/SVG/oversized file;
- a signed-URL test: valid within the window, expired and tampered URLs rejected;
- a login/logout cookie trace showing regeneration and invalidation.

Complete when the guard and policy for each route are recorded, every ID route has a resource check, validation and assignment are explicit, session/CSRF behavior is verified, uploads are contained, and a two-user test proves denial. Never claim an unrun check passed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

| Skill | Load when | Boundary |
|---|---|---|
| `laravel` | The app is unfamiliar or the task is broad | Family entry point |
| `laravel-architecture` | Route/middleware/provider wiring is involved | Application structure |
| `laravel-data` | The ownership rule, tenant scope or query is the real issue | Persistence |
| `laravel-background` | Tokens, mail or jobs are part of the flow | Background delivery |
| `laravel-frontend-deploy` | Cookie flags, CSP, assets or release exposure are involved | Delivery and release |
| `authentication-authorization` | The policy model should be generic or cross-framework | Authorization design |
| `authentication-sessions` | Session lifecycle theory dominates | Session mechanics |
| `authentication-oauth-oidc` | Passport is acting as an OAuth2/OIDC provider | Protocol design |
| `security` | Threat modeling or cryptographic review is needed | Security family |
| `security-secrets` | Key storage, rotation or leak response | Secret handling |
| `testing` | The authorization test harness is missing | Test strategy |
| `php` (planned) | Language behavior is the question | Record the gap |

## External recommendations

None. No entry in the external recommendation catalog applies to Laravel security work; this skill uses official Laravel, OWASP and PHP documentation plus first-party guidance. Nothing is installed, copied or bundled.

## Sources

- Laravel 13.x documentation, *Authorization*, *Validation*, *Authentication*, *Session*, *CSRF Protection*, *Sanctum*, *Passport*, *File Storage* and *URL Generation* (13.x selector) — https://laravel.com/docs/authorization, https://laravel.com/docs/validation, https://laravel.com/docs/sanctum, https://laravel.com/docs/passport, https://laravel.com/docs/csrf, https://laravel.com/docs/session, https://laravel.com/docs/filesystem, https://laravel.com/docs/urls — accessed 2026-12-08.
- Laravel, *Release Notes* (13.x; `PreventRequestForgery`, PHP 8.3–8.5) — https://laravel.com/docs/releases — accessed 2026-12-08.
- Laravel Sanctum v4.5.0 and Laravel Passport v13.12.0 releases (2026-11-17) — https://github.com/laravel/sanctum/releases and https://github.com/laravel/passport/releases — accessed 2026-12-08.
- OWASP ASVS and OWASP Top Ten (A01 Broken Access Control) — https://owasp.org/www-project-application-security-verification-standard/ and https://owasp.org/www-project-top-ten/ — accessed 2026-12-08.
- The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Authorization](references/authorization.md) | Designing policies/gates, fixing IDOR, choosing 403 versus 404, tenant scoping |
| [Input and mass assignment](references/input-and-mass-assignment.md) | FormRequests, nested rules, `$fillable`, DTO mapping, privilege fields |
| [Sessions, CSRF and tokens](references/sessions-csrf-tokens.md) | Sanctum/Passport choice, cookie flags, regeneration, CSRF exclusions |
| [Deployment hardening](references/deployment-hardening.md) | Uploads, signed URLs, rate limits, headers, `APP_DEBUG`/`APP_KEY` |
| [Sources](references/sources.md) | Confirming a version, default or URL behind a claim |
