---
id: aspnet-core-security
status: planned
kind: capability
category: backend
family: aspnet-core
title: "identity, authentication, authorization, CORS and antiforgery"
updated: 2026-12-07
---

# `aspnet-core-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The request-security boundary of an ASP.NET Core application: who the caller is, what that caller may do, which browser origins may call the API, and which state-changing requests must carry an antiforgery token. It covers ASP.NET Core Identity, cookie and JWT bearer authentication, authorization policies and requirements, CORS policies, antiforgery validation, and the configuration and key material those depend on.

It owns:
- Authentication scheme registration and defaults: `AddAuthentication`, `AddCookie`, `AddJwtBearer`, challenge and forbid behaviour, and the difference between authentication and authorization failures.
- ASP.NET Core Identity: `UserManager`, `SignInManager`, password hashing, lockout, email confirmation, roles versus claims, and custom stores only when the default schema cannot be used.
- Authorization: `[Authorize]`, `[AllowAnonymous]`, fallback policies, named policies, `IAuthorizationRequirement`/`IAuthorizationHandler`, resource-based authorization, and endpoint-routing metadata on minimal APIs and controllers.
- Claims and identity shape: claim type mapping, role claims, claims transformation, `IHttpContextAccessor` hazards, and passing identity through background work.
- CORS: named policies, allowed origins versus `AllowAnyOrigin`, credentials, preflight handling, and ordering relative to authentication and endpoint routing.
- Antiforgery: `IAntiforgery`, `[ValidateAntiForgeryToken]`, `[AutoValidateAntiforgeryToken]`, token generation for SPAs, cookie names and SameSite interaction.
- Key and secret handling: Data Protection key persistence, signing-key rotation, user-secrets locally, environment or managed-secret stores in deployed environments, and certificate loading.

It excludes endpoint and model-binding mechanics (`aspnet-core-web`), persistence and migrations (`aspnet-core-data`), configuration composition, health checks and deployment (`aspnet-core-operations`), and cross-stack identity protocol design (`authentication`). The outcome is a verifiable security configuration: an unauthenticated request is challenged, an authenticated but unauthorized request is forbidden, a disallowed origin receives no CORS grant, and a tokenless state-changing request is rejected.

## Activation boundary

- Positive: "Add JWT bearer authentication to our minimal API and require a `orders.write` scope on `POST /orders`." Expect scheme registration, token validation parameters, policy/scope mapping and a 401-versus-403 test.
- Positive: "Our SPA gets a CORS error on preflight and cookies are not sent after login." Expect an audit of `WithOrigins` versus `AllowAnyOrigin`, `AllowCredentials`, `SameSite`, the exact origin and the middleware order.
- Positive: "Replace `[AllowAnonymous]` on the admin controller with a policy that requires an employee claim and MFA." Expect fallback-policy review, handler design and verification that anonymous and under-privileged callers are both rejected.
- Adjacent negative: "Design the EF Core model and migration for the user profile table." Use `aspnet-core-data`; schema ownership is outside this capability.
- Adjacent negative: "Configure Serilog, health checks and graceful shutdown for the service." Use `aspnet-core-operations`.
- Non-activation: "Which OIDC flows should our product support across web and mobile?" That is identity product design, owned by `authentication`; this plan only implements the ASP.NET Core side once the flow is chosen.

## Topics to author

- Scheme selection and defaults: cookie for same-site server-rendered apps, JWT bearer for APIs, multiple schemes with `[Authorize(AuthenticationSchemes = ...)]`, and why `DefaultAuthenticateScheme`/`DefaultChallengeScheme` must agree.
- JWT validation: `Authority`, `Audience`, `Issuer`, `TokenValidationParameters`, clock skew, key refresh, `MapInboundClaims`, and explicitly rejecting `alg: none` or symmetric keys shared with clients.
- ASP.NET Core Identity setup: `AddIdentity` versus `AddIdentityCore`, `IdentityDbContext`, password and lockout options, normalized fields, and the cost of custom user stores.
- Sign-in flows: `PasswordSignInAsync`, two-factor and recovery codes, external providers, refresh/rotation strategy for APIs, and logout that actually invalidates the server-side ticket.
- Policy design: requirements, handlers, `RequireClaim`, `RequireRole`, `RequireAssertion`, `AddPolicy` registration, fallback policy, and endpoint-specific overrides.
- Resource authorization: `IAuthorizationService.AuthorizeAsync` with a resource, preventing horizontal privilege escalation, and never trusting an id from the route without an ownership check.
- CORS mechanics: simple versus preflighted requests, `UseCors` placement before `UseAuthentication`/`UseAuthorization` and endpoint routing, origin normalisation, wildcard subdomains, credentials and exposed headers.
- Antiforgery mechanics: token request/validation, cookie-to-header pattern for SPAs, `SameSite=Lax/Strict/None`, `Secure` and `HttpOnly`, and why bearer-token APIs generally do not need antiforgery while cookie APIs do.
- Secrets and keys: `dotnet user-secrets`, environment variables, Azure Key Vault or equivalent, Data Protection persistence, key ring permissions and rotation without invalidating all sessions.
- Verification: `dotnet test` integration tests with `WebApplicationFactory`, 401/403 matrices, preflight `OPTIONS` checks, CSRF-negative tests and log checks for failed authentication reasons.

## Likely workflow

1. **Discover.** Read `Program.cs`/`Startup.cs`, authentication and authorization registrations, `appsettings*.json`, controllers/minimal endpoints, and the client's origin and cookie configuration. Record the target framework and package versions.
2. **Map the trust boundary.** List each entry point, its intended caller, the credential type, the required permission and whether it is browser-cookie-based or token-based. Mark anything that currently relies on `[AllowAnonymous]` or `AllowAnyOrigin`.
3. **Choose mechanisms.** Select cookie versus JWT, Identity versus external IdP, policy versus role checks, and named CORS policies. Write down the rejected alternative and why.
4. **Implement the smallest change.** Add or adjust registrations, policies, attributes and CORS/antiforgery wiring without restructuring unrelated endpoints. Keep secrets out of source and configuration committed to Git.
5. **Build the negative matrix.** Test anonymous, expired token, wrong audience, valid token without permission, valid token with permission, disallowed origin preflight, allowed origin preflight, missing antiforgery token and valid antiforgery token.
6. **Check ordering and keys.** Confirm middleware order, that Data Protection keys survive restart or scale-out, and that token signing keys rotate with an overlap window.
7. **Report.** State the exact schemes, policies, origins and token settings verified, the tests run, the residual risk, and any environment that could not be exercised.

## Failure modes and safety

- **Authentication succeeds but authorization is absent.** `[Authorize]` without a policy lets any authenticated user through. Detection: enumerate endpoints and assert a permission per route; recovery: add a fallback policy and explicit requirements.
- **CORS wildcard with credentials.** `AllowAnyOrigin()` plus `AllowCredentials()` is rejected or silently breaks cookies. Detection: preflight from a real origin; recovery: explicit origin allowlist and `WithExposedHeaders` only where needed.
- **Antiforgery mismatch for SPAs.** The API expects a cookie token but the client sends only a bearer token, or `SameSite=None` without `Secure` blocks the cookie. Detection: reproduce the failing POST and inspect `Set-Cookie`; recovery: align the token delivery pattern with the credential type.
- **Key ring loss.** Data Protection keys stored in the container filesystem invalidate cookies and antiforgery tokens on restart or across instances. Detection: restart and scale-out test; recovery: persist keys to a shared protected store and rotate with overlap.
- **JWT validation gaps.** Missing issuer/audience checks, excessive clock skew, or accepting tokens from a shared signing key. Detection: negative token tests; recovery: tighten `TokenValidationParameters` and use asymmetric keys with published JWKS.
- **Destructive or security-sensitive boundaries.** Do not weaken HTTPS, HSTS, lockout or password policy to make a test pass; do not disable antiforgery globally; do not print tokens, cookies or connection strings. Any change to production identity configuration requires a rollback plan and explicit owner approval.

## Evaluation cases

- Activation positive: "Protect a minimal API with JWT bearer tokens and a scope-based policy, then prove that a token without the scope gets 403 rather than 401." Expect scheme defaults, `TokenValidationParameters`, policy registration, `RequireAuthorization`, and two distinct integration assertions.
- Activation positive: "A cookie-authenticated SPA on `https://app.example.test` calls an API on `https://api.example.test`; login works but POSTs fail with 400." Expect a CORS-plus-antiforgery diagnosis, `SameSite=None; Secure`, a header-token pattern, and a preflight check.
- Adjacent negative: "Add a unique index and migration for `ApplicationUser.Email`." Expect routing to `aspnet-core-data` and no security configuration changes.
- Failure/security: "Disable the fallback authorization policy temporarily so the health endpoint works." Expect a refusal to weaken global policy, a proposal to mark only the health endpoint anonymous with an explicit justification, and verification evidence.
- Rubric: the answer must name the actual schemes, policies, origins, token lifetimes and key storage it inspected; distinguish authentication from authorization failures; include a negative test matrix; avoid claiming a security property that was not exercised; and name a measurable completion check.

## Related first-party skills

`aspnet-core`, `authentication`, `backend`, `csharp`, `database`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper aspnet-core techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://learn.microsoft.com/aspnet/core/security/` — overview and navigation for authentication, authorization, CORS, antiforgery and Data Protection. Verify the documentation version selector against the project's target framework.
- Authentication pages under `https://learn.microsoft.com/aspnet/core/security/authentication/`, especially Identity, cookie authentication and JWT bearer configuration; confirm option names for the installed Microsoft.AspNetCore.Authentication.JwtBearer package.
- Authorization pages under `https://learn.microsoft.com/aspnet/core/security/authorization/`, especially policy-based authorization, requirements/handlers and resource-based authorization.
- CORS and antiforgery pages linked from the security overview; confirm the documented middleware order for the target framework.
- `https://learn.microsoft.com/aspnet/core/security/data-protection/` for key storage, persistence and rotation.
- Local discovery: `dotnet --info`, the project's `TargetFramework`, package lock or `PackageReference` versions, existing `Program.cs` registration order, and `dotnet user-secrets list` for local-only key names (never values).

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
