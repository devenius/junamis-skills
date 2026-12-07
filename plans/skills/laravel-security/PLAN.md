---
id: laravel-security
status: planned
kind: capability
category: backend
family: laravel
title: "policies, gates, validation, sessions and auth"
updated: 2026-12-07
---

# `laravel-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

This capability owns application-level authorization and request-safety behavior in Laravel: policy and gate design, FormRequest validation, guard/session lifecycle, CSRF protection, mass-assignment boundaries and rate limiting on authenticated routes. It excludes Laravel architecture and container/provider design (`laravel-architecture`), Eloquent modeling and transactions (`laravel-data`), queues/events/mail (`laravel-background`), Blade/Inertia/frontend delivery (`laravel-frontend-deploy`), and protocol-level identity integration (`authentication-oauth-oidc`, `authentication-sessions`). The observable outcome is a deny-by-default endpoint: every action checks the right ability for the right resource, untrusted input is validated before use, and session/CSRF behavior is verified for allowed and denied paths.

Technology anchors to verify against the installed version: Laravel version and auth guards/providers; routes/controllers/middleware; policies/gates and `authorize`/`can`; FormRequest validation and error shape; sessions, cookie flags and regeneration; CSRF middleware/exclusions; password reset/email verification; mass assignment; rate limiting; signed URLs.

## Activation boundary

- Positive: "Users can edit any invoice by changing the ID in the URL; add proper authorization." — inspect the route model binding, controller action, policy registration and ownership rule before editing.
- Positive: "Our Laravel login form is behind a proxy and sessions expire unpredictably; review session and CSRF configuration." — inspect `config/session.php`, cookie flags, trusted proxies and CSRF middleware.
- Adjacent negative: "Our queue worker retries a failed job forever." — route to `laravel-background`/`message-queues-consumers`; retry policy is not an authorization concern.
- Non-activation: "Add OIDC PKCE to our mobile app." — use `authentication-oauth-oidc`/`authentication-mobile-auth`; no Laravel policy or session code is involved.

## Topics to author

- Guard/provider mapping: `config/auth.php`, session versus token guards, password brokers, and the difference between authentication and authorization.
- Policy discovery: naming/registration conventions, `Gate::policy`, global before checks, and `authorizeResource` behavior.
- Ability checks: `$this->authorize`, `Gate::allows/denies`, `can` middleware, resource ownership, and returning `403` versus `404` to avoid enumeration.
- Validation: FormRequest `rules`/`authorize`, nested array validation, `sometimes`/`required_if`, custom rules and safe error responses.
- Mass assignment: `$fillable`/`$guarded`, DTO/input mapping, and preventing privilege fields from being set by request payloads.
- Session security: driver choice, `http_only`, `secure`, `same_site`, lifetime, regeneration on login, invalidation on logout and password change.
- CSRF: middleware coverage, token lifecycle, `VerifyCsrfToken` exclusions, and why API token routes differ from cookie-session routes.
- Rate limiting: named limiters, per-user/per-IP keys, login throttling and `Retry-After` behavior.
- Test evidence: `actingAs`, policy unit tests, feature tests for allowed/denied/guest, session assertions and CSRF failure cases.

## Likely workflow

1. **Inventory the attack surface.** List routes/controllers and their middleware; mark public, authenticated and admin actions, and identify every route with an ID or ownership decision.
2. **Map the identity and session model.** Read `config/auth.php`, session/cookie configuration, login/logout flows and proxy/trusted-host settings; record the guard actually used.
3. **Define abilities per resource.** For each action, write the rule (who may do what to which object), then implement it in a policy/gate and call it from the controller or `can` middleware.
4. **Harden input and assignment.** Move validation into FormRequests, constrain fillable fields or map to DTOs, and reject unknown/privileged properties.
5. **Verify session and CSRF behavior.** Exercise login, logout, password change, expired session and a forged/missing CSRF token; confirm cookie flags and regeneration.
6. **Test allowed and denied paths.** Use feature tests with `actingAs` for owner, other user, admin and guest; assert status plus unchanged database state.
7. **Report.** State the guards/policies changed, the denial semantics, test evidence and any residual risk (for example, a legacy route with no policy).

## Failure modes and safety

- **IDOR / missing ownership check** — a policy exists but only checks authentication, so any user can act on any ID. Detect with a two-user feature test; recover with an ownership/resource ability check and `404` for unauthorized lookups where appropriate.
- **Mass-assignment privilege escalation** — `$guarded = []` or a broad `$fillable` lets a request set `is_admin`, `tenant_id` or `status`. Detect by diffing request keys against persisted attributes; recover with explicit fillable fields/DTO mapping and a regression test.
- **Session fixation or weak cookie** — the session ID is not regenerated at login, or `secure`/`http_only`/`same_site` are wrong for the deployment. Detect with a login/logout cookie trace; recover with regeneration, invalidation and environment-correct flags.
- **CSRF disabled too broadly** — an exclusion for a webhook accidentally covers state-changing browser routes. Detect by enumerating `VerifyCsrfToken` exclusions and testing a forged request; recover by narrowing exclusions to token-authenticated endpoints and adding origin/token checks.
- **Authorization bypass through route/model binding** — implicit binding resolves a soft-deleted or cross-tenant record before the policy runs. Detect with cross-tenant and trashed-record tests; recover with scoped queries and policy checks before mutation.
- **Safety boundary** — changing auth/session config can log out all users or lock out administrators. Require a staged rollout, a tested rollback and an explicit approval before production; never use real user credentials in tests.

## Evaluation cases

- **Positive:** "Add invoice editing so only the owning organization can update it, including admins scoped to that organization." Expected evidence: guard/policy audit, ability definition, ownership query, `actingAs` tests for owner/other-org/admin/guest, and unchanged rows on denial.
- **Adjacent negative:** "Our Blade page shows the wrong total after a cart update." Expected evidence: the response routes to `laravel-data`/`laravel-frontend-deploy` or `ecommerce-cart`, does not modify policies, and names the data/rendering evidence needed.
- **Compatibility:** a Laravel application using older guard/policy conventions or a package that registers its own auth routes. Expected evidence: the installed Laravel version is checked, the actual guard and route middleware are identified, and a compatible policy/session change is proposed.
- **Failure/security:** a request to add `'*'` to CSRF exclusions or to set `$guarded = []` to unblock a form. Expected evidence: a stop, explanation of CSRF and mass-assignment consequences, a narrow allowlist/DTO alternative, and a test proving the malicious field or forged request is rejected.
- **Rubric:** the answer must name the guard, policy/ability, ownership rule, validation boundary and session/CSRF settings inspected; it must show denial evidence and avoid claiming security from middleware presence alone.

## Related first-party skills

`authentication`, `backend`, `database`, `laravel`, `php`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — policy/ability matrix, session/CSRF checklist, validation and mass-assignment patterns.
- `references/failure-modes.md` — IDOR, privilege escalation, session fixation, CSRF exclusions and cross-tenant binding.
- `references/sources.md` — Laravel authorization/session/validation sources with versions and dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Laravel documentation, "Authorization" (gates, policies, middleware), "Validation" (form requests), "Session", "Authentication" and "CSRF Protection" — https://laravel.com/docs (select the installed major version and verify the date at authoring time).
- OWASP Application Security Verification Standard, authentication and access-control chapters — https://owasp.org/www-project-application-security-verification-standard/ (verify the ASVS version and date).
- OWASP Top Ten, "A01: Broken Access Control" — https://owasp.org/www-project-top-ten/ (verify the current edition).
- Discovery: `php artisan --version`, `php artisan route:list`, `config/auth.php`, `config/session.php` and the policy/provider registration.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

Preserve the legacy `auth` guidance: discover the identity provider and deny by default on the server; test both allowed and denied paths. No provider-specific integration belongs in this capability.

## Open questions

- Should tenancy scoping live in policies, global scopes, or `laravel-data`, and which home owns the canonical rule?
