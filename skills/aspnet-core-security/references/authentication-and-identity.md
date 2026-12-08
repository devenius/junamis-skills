# Authentication and identity

## Scheme registration

```csharp
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = configuration["Auth:Authority"];
        options.Audience = configuration["Auth:Audience"];
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });
```

Defaults matter: `DefaultScheme` sets authenticate, challenge and forbid unless overridden. If they disagree with the registered handler, challenges fail or use the wrong response. With several schemes, set defaults explicitly or use a policy scheme.

## JWT bearer

- Validate issuer, audience, lifetime and signature; do not disable a check to make a token pass.
- Fetch signing keys from the authority's JWKS; allow key refresh and overlap during rotation.
- Reject `alg: none` and symmetric keys shared with clients. Use asymmetric keys.
- Keep clock skew small (the default is measured in minutes, not seconds).
- `MapInboundClaims` changes claim names; decide once and keep policy claim types consistent with the client and Identity.
- Short access-token lifetimes plus refresh/rotation belong to `authentication-sessions`; this skill implements validation.
- Do not put roles or scopes in a token without validating that the issuer actually sets them.

## Cookie authentication

```csharp
builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Lax;      // None requires Secure for cross-site
        options.SlidingExpiration = false;
        options.LoginPath = "/account/login";
        options.Events.OnRedirectToLogin = context =>
        {
            if (context.Request.Path.StartsWithSegments("/api"))
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            }
            context.Response.Redirect(context.RedirectUri);
            return Task.CompletedTask;
        };
    });
```

- `SameSite=Lax` is the browser default and the ASP.NET Core cookie default; cross-site SPA calls need `None` plus `Secure` and HTTPS.
- `HttpOnly` prevents script access; the antiforgery request token is intentionally readable, the auth cookie is not.
- Sign-out should delete the cookie and, where revocation matters, invalidate the server-side ticket.
- Redirecting an API client to an HTML login page produces misleading 200s; switch to 401 for API paths.

## ASP.NET Core Identity

- `AddDefaultIdentity<TUser>()` adds Identity UI, cookie auth and the default stores. `AddIdentityCore<TUser>()` adds the core services without the UI/cookie, useful for APIs issuing their own tokens.
- `IdentityDbContext<TUser, TRole, TKey>` owns the user/role/claim schema; schema changes belong to `aspnet-core-data`.
- Configure password, lockout, sign-in and user options explicitly; defaults change between releases.
- `PasswordSignInAsync` returns `Succeeded`, `LockedOut`, `NotAllowed` and `RequiresTwoFactor`; handle each rather than collapsing to a boolean.
- Prefer claims/roles from the store over duplicated authorization tables; custom stores are expensive to maintain.
- Email confirmation and two-factor are security-relevant, not cosmetic. Recovery codes need safe storage and rotation.
- Identity's password hashing and token providers depend on Data Protection keys; losing the ring invalidates tokens.

## OIDC

Use `AddOpenIdConnect` for an external IdP. Set `Authority`, `ClientId`, `ClientSecret` (from a secret store), `ResponseType = "code"`, `SaveTokens` deliberately, and map claims explicitly. PKCE and the chosen flow belong to `authentication-oauth-oidc`; implement only the ASP.NET Core wiring here.

## Passing identity through work

`IHttpContextAccessor` is for request-bound code only. Background work must receive the `ClaimsPrincipal` or the needed claims explicitly and re-check authorization on its own scope. Never store `HttpContext` in a singleton.

## Tests

- Anonymous request → 401/redirect.
- Expired token → 401.
- Wrong audience or issuer → 401.
- Valid token, missing permission → 403.
- Valid token, permission present → 200.
- Cookie flow: login, POST without antiforgery → 400, with token → success, logout → subsequent request 401.
