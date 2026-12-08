---
name: aspnet-core-security
description: "Use for the ASP.NET Core request-security boundary: choosing and configuring cookie, JWT bearer or OIDC authentication schemes, ASP.NET Core Identity, authorization policies and requirements, resource-based ownership checks, CORS policies, antiforgery and the .NET 11 automatic CSRF middleware, Data Protection keys, secrets, security headers and rate limiting. Not for endpoint binding, EF Core migrations or hosting and health checks."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: aspnet-core
  category: backend
  kind: capability
---

# ASP.NET Core security

## Purpose and activation

This capability owns who the caller is, what the caller may do, which browser origins may call the API, and which state-changing requests must carry an antiforgery token. It covers Identity, cookie/JWT/OIDC authentication, policy-based authorization, CORS, CSRF, Data Protection and the configuration those depend on.

Activate when:

- an API needs JWT bearer authentication and a scope- or claim-based policy;
- a cookie-authenticated SPA fails POSTs with CORS or antiforgery errors;
- an endpoint is protected by `[Authorize]` but not by the intended permission;
- Identity setup, sign-in, lockout, roles versus claims or a custom store is the subject;
- Data Protection keys reset on restart or scale-out, or secrets are in the wrong place;
- 401 versus 403 behaviour, CORS preflight, CSRF, headers or rate limiting must be verified.

The outcome is a verifiable configuration: an unauthenticated request is challenged, an authenticated but unauthorized request is forbidden, a disallowed origin gets no CORS grant, and a tokenless state-changing cookie request is rejected.

## When not to use

- **Endpoint routing, binding, validation, filters or result shaping**: use `aspnet-core-web`.
- **EF Core model, migrations, Identity schema changes or query tuning**: use `aspnet-core-data`.
- **Configuration precedence, health checks, telemetry, shutdown or containers**: use `aspnet-core-operations`.
- **SDK and pipeline discovery across concerns**: start with `aspnet-core`.
- **OIDC flow selection, token lifetime strategy, cross-platform session design or credential UX**: use `authentication`, `authentication-oauth-oidc`, `authentication-credentials` or `authentication-sessions`; this skill implements the ASP.NET Core side.
- **Generic web threat modelling or secure design**: use `security-web-security`, `security-secure-design` or `security-threat-modeling`.
- **Secret storage mechanics independent of ASP.NET Core**: use `security-secrets`.
- **C# language details**: use `csharp` (planned).

## Project discovery

| Area | Evidence to collect |
|---|---|
| Framework | TFM, `Microsoft.AspNetCore.Authentication.*`, `Microsoft.AspNetCore.Identity.*`, `Microsoft.AspNetCore.Authorization` versions |
| Schemes | `AddAuthentication` defaults (`DefaultScheme`, `DefaultAuthenticateScheme`, `DefaultChallengeScheme`, `DefaultForbidScheme`), `AddCookie`, `AddJwtBearer`, `AddOpenIdConnect`, `AddIdentity*` |
| Identity | `IdentityDbContext` or custom store, password/lockout/sign-in options, email confirmation, two-factor, roles versus claims |
| Authorization | `[Authorize]`, `[AllowAnonymous]`, fallback policy, named policies, requirements/handlers, resource-based checks |
| CORS | Policy names, `WithOrigins`/`AllowAnyOrigin`, `AllowCredentials`, `WithHeaders`, `WithExposedHeaders`, `UseCors` placement |
| CSRF | Token antiforgery (`UseAntiforgery`, `[ValidateAntiForgeryToken]`, `IAntiforgery`) and, on .NET 11, automatic CSRF middleware; cookie `SameSite`/`Secure` |
| Keys and secrets | Data Protection persistence location and protection, certificate source, user-secrets IDs, environment variable names (never values) |
| Headers and limits | HSTS, HTTPS redirection, security headers, rate limiter policies |
| Tests | `WebApplicationFactory` auth tests, 401/403 matrix, preflight and CSRF-negative tests |
| Acceptance | Named schemes, policies, origins and token settings, each with an observed status |

```bash
dotnet --info
rg -n "AddAuthentication|AddCookie|AddJwtBearer|AddOpenIdConnect|AddIdentity|AddAuthorization|AddCors|UseCors|UseAntiforgery|RequireAuthorization|\[Authorize" --glob "*.cs"
dotnet user-secrets list   # key names only, local development, never commit output
```

If the scheme defaults or policy set cannot be determined, stop and report it rather than guessing.

## Workflow

1. **Discover.** Read `Program.cs`/`Startup.cs`, auth registrations, `appsettings*.json`, endpoints and the client origin/cookie setup. Record the TFM and package versions.
2. **Map the trust boundary.** For each entry point list the intended caller, credential type, required permission, and whether it is cookie- or token-based. Mark anything relying on `[AllowAnonymous]`, `AllowAnyOrigin` or a missing policy.
3. **Choose mechanisms.** Select cookie versus JWT, Identity versus external IdP, policy versus role, and named CORS policies. Record the rejected alternative and why.
4. **Implement the smallest change.** Adjust registrations, policies, attributes and CORS/CSRF wiring without restructuring unrelated endpoints. Keep secrets out of source.
5. **Build the negative matrix.** Test anonymous, expired token, wrong audience, valid token without permission, valid token with permission, disallowed-origin preflight, allowed-origin preflight, missing antiforgery token and valid token.
6. **Check ordering and keys.** Confirm middleware order, that Data Protection keys survive restart and scale-out, and that signing keys rotate with overlap.
7. **Report.** State the exact schemes, policies, origins and token settings verified, the tests run, residual risk and any environment not exercised.

### Scheme selection

| Scenario | Mechanism | Notes |
|---|---|---|
| Same-site server-rendered app | Cookie authentication | Antiforgery/CSRF required for state-changing requests |
| SPA + API on different origins | Cookie with explicit CORS + credentials, or bearer tokens | `SameSite=None; Secure` for cross-site cookies; header token pattern |
| API / mobile / service-to-service | JWT bearer | Validate issuer, audience, lifetime and signing key |
| Enterprise SSO | OpenID Connect | Choose the flow with `authentication-oauth-oidc` |
| Local user accounts | ASP.NET Core Identity | Prefer the built-in stores unless the schema forces otherwise |

### 401 versus 403

- No or invalid credential → authentication challenge → `401` (or a redirect for cookie schemes).
- Valid credential, insufficient permission → authorization forbid → `403`.
- `[Authorize]` without a policy admits any authenticated user; a fallback policy closes that gap.
- Resource ownership must be checked against the resource, not only the route id.

## Correctness, security and operations

**Correctness.** `DefaultAuthenticateScheme` and `DefaultChallengeScheme` must agree with the registered handler or challenges fail silently. Multiple schemes need explicit `[Authorize(AuthenticationSchemes = "...")]` or a policy scheme. Cookie sign-out must invalidate the server-side ticket where revocation matters; deleting the cookie alone is not revocation. MapInboundClaims changes claim names between JWT libraries and Identity.

**Security.** Use asymmetric signing keys with published JWKS; never accept `alg: none` or a symmetric key shared with clients. Validate issuer, audience and lifetime with a small clock skew. Do not combine `AllowAnyOrigin` with `AllowCredentials`; the framework rejects it, and `SetIsOriginAllowed(_ => true)` with credentials is equally unsafe. Prefer explicit origins. Persist Data Protection keys to a shared protected store before scale-out. Keep secrets in user secrets or a managed store, rotate anything exposed, and never log tokens, cookies or connection strings. Do not weaken HTTPS, HSTS, lockout or password policy to make a test pass.

**Antiforgery and CSRF.** Token-based antiforgery protects cookie flows; ASP.NET Core 11 also enables automatic CSRF middleware by default in `WebApplication.CreateBuilder`, which evaluates `Sec-Fetch-Site`/`Origin` and reuses CORS trust (an allowed origin plus `AllowCredentials`). Both record a verdict on `IAntiforgeryValidationFeature`. Bearer-token APIs generally opt out per endpoint (`DisableAntiforgery`/`[IgnoreAntiforgeryToken]`), never globally without justification.

**Operations.** Keys, certificates and origins differ per environment; verify each. Rate limiting and security headers belong in the pipeline with deliberate order. Confirm the deployment's forwarded-headers setup so redirects and origin checks see the real scheme and host.

**Version-dependent advice.** Authentication handler options, JWT claim mapping, Identity defaults, antiforgery integration and automatic CSRF changed across majors; .NET 11 adds the automatic CSRF middleware. Confirm each API against the project TFM.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Authenticated but unauthorized (missing policy) | Any authenticated user reaches the endpoint | Add a fallback policy and explicit requirements; enumerate endpoints and assert a permission per route |
| CORS wildcard with credentials | Preflight fails or cookies silently drop | Explicit origin allowlist; `WithExposedHeaders` only as needed |
| Antiforgery mismatch | POST fails 400; `Set-Cookie` shows the wrong `SameSite` | Align token delivery with credential type; header-token pattern for SPAs |
| Data Protection key loss | Cookies and antiforgery tokens invalid after restart or on another instance | Persist keys to a shared protected store; rotate with overlap |
| JWT validation gap | Token with wrong audience/issuer or long skew is accepted | Tighten `TokenValidationParameters`; negative tests |
| Scheme default mismatch | Challenge throws or returns the wrong handler's response | Align default authenticate/challenge/forbid schemes; test each scheme |
| Over-broad CORS trust for CSRF | A wildcard credentialed policy makes every origin CSRF-trusted | Narrow origins; avoid wildcard subdomains that users control |
| Secret exposure | Token, cookie or connection string in logs or source | Rotate, redact, move to a secret store, add a redaction test |

Do not disable antiforgery globally, weaken HTTPS or print tokens to diagnose. Any production identity change needs a rollback plan and owner approval.

## Verification and completion criteria

```bash
dotnet test --filter "FullyQualifiedName~Security"
curl -i https://localhost:<port>/protected                      # expect 401
curl -i https://localhost:<port>/protected -H "Authorization: Bearer <token>"   # expect 200/403 by policy
curl -i -X OPTIONS https://localhost:<port>/orders \
  -H "Origin: https://app.example.test" -H "Access-Control-Request-Method: POST"
```

Use short-lived test tokens and never production credentials. Complete when the negative matrix passes, scheme defaults and policy names are recorded, origins are explicit, keys survive restart/scale-out, and any unexercised environment is labelled. Never claim a security property that was not tested.

## Related first-party skills

- `aspnet-core` — family entry point.
- `aspnet-core-web` — endpoint and middleware placement.
- `aspnet-core-data` — Identity schema and persistence.
- `aspnet-core-operations` — configuration, health and hosting.
- `authentication`, `authentication-authorization`, `authentication-oauth-oidc`, `authentication-sessions`, `authentication-credentials` — protocol and policy design.
- `security-web-security`, `security-secrets`, `security-secure-design`, `security-threat-modeling` — threat model, secret lifecycle and review.
- `backend`, `backend-http-api` — general service conventions.
- `csharp` (planned) — language features in handlers and policies.
- `database`, `testing` — schema and test strategy.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies. First-party fallback: this skill, the family entry and the `authentication*`/`security*` skills.

## Sources

All opened 2026-12-08.

- Prevent Cross-Site Request Forgery (XSRF/CSRF) attacks in ASP.NET Core, updated 2026-12-04 (token antiforgery, .NET 11 automatic CSRF middleware, CORS trust, opt-out). https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-11.0
- Enable Cross-Origin Requests (CORS) in ASP.NET Core, updated 2026-12-04 (policy options, credentials, preflight, middleware order). https://learn.microsoft.com/en-us/aspnet/core/security/cors?view=aspnetcore-11.0
- ASP.NET Core middleware, updated 2026-12-03 (authentication, authorization, antiforgery ordering). https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-11.0
- What's new in ASP.NET Core in .NET 11, updated 2026-11-23. https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11?view=aspnetcore-11.0
- .NET and .NET Core Support Policy, updated 2026-11-10. https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Authentication and identity](references/authentication-and-identity.md) | Choosing schemes, configuring JWT/cookie/OIDC, or setting up Identity and sign-in |
| [Authorization and CORS](references/authorization-and-cors.md) | Designing policies, requirements, resource checks, fallback policy or origin allowlists |
| [CSRF, keys and secrets](references/csrf-keys-and-secrets.md) | Antiforgery or automatic CSRF fails, Data Protection keys reset, or secrets must move |
| [Sources](references/sources.md) | Confirming a version, page or date behind a claim |
