# CSRF, keys and secrets

## Two CSRF layers in ASP.NET Core

| Layer | Activation | Validates |
|---|---|---|
| Token antiforgery | `app.UseAntiforgery()` (or MVC/Razor Pages filters) and `IAntiforgery` | Synchronized form field + cookie token pair |
| Automatic CSRF middleware | .NET 11: enabled by default by `WebApplication.CreateBuilder` | `Sec-Fetch-Site` / `Origin` request metadata |

The automatic middleware records a verdict on `IAntiforgeryValidationFeature`; form consumers (MVC actions with antiforgery, minimal-API form binding, Blazor SSR, direct form reads) turn an invalid verdict into `400 Bad Request`. It does not reject a JSON endpoint that never reads a form. Token validation, when present, takes precedence over the metadata verdict.

Opt out per endpoint, not globally: `.DisableAntiforgery()` or `[IgnoreAntiforgeryToken]`, and only when the endpoint is not browser-reachable with ambient cookies (for example a bearer-token API or a webhook). The global `DisableCsrfProtection` switch is an escape hatch, not a configuration choice.

## Cookie settings that interact with CSRF

- `SameSite=Lax` blocks cross-site POST cookies but still sends cookies on top-level GET; never mutate state on GET.
- `SameSite=None` requires `Secure` and HTTPS; without it the browser drops the cookie.
- `HttpOnly` on the authentication cookie; the antiforgery request token must be readable by the SPA, so it is usually delivered in a non-HttpOnly cookie or a response body and sent back in a header.
- `SecurePolicy = Always` outside development.
- Subdomains share cookies under the parent domain; do not host untrusted apps on a sibling subdomain.

## SPA pattern

1. Server issues the antiforgery cookie plus a request token (for example `GET /csrf` returning the token, or `IAntiforgery.GetAndStoreTokens`).
2. Client sends the request token in a header (`X-CSRF-TOKEN`) on every unsafe request.
3. Server configures `AntiforgeryOptions.HeaderName` and validates.
4. CORS exposes only the headers the client needs, and `AllowCredentials` only for the exact origin.

```csharp
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
});

app.UseAntiforgery();
```

## Data Protection

Antiforgery tokens, authentication cookies and Identity tokens are protected with the Data Protection key ring. Defaults are often per-machine or per-container; keys lost on restart invalidate every session and token.

```csharp
builder.Services.AddDataProtection()
    .PersistKeysToFileSystem(new DirectoryInfo("/var/keys"))
    .SetApplicationName("orders-api")
    // .ProtectKeysWithCertificate(certificate)
    ;
```

- Persist to a shared, access-controlled store for scale-out.
- Encrypt keys at rest where the store is not already protected.
- Rotate with an overlap window; do not delete the old key immediately.
- The application name isolates keys; changing it invalidates existing payloads.
- Verify by restarting an instance and checking that an existing cookie still works, and by testing two instances.

## Secrets

| Environment | Store |
|---|---|
| Local development | `dotnet user-secrets` (outside the repo) |
| CI | Masked pipeline secrets, short-lived |
| Deployed | Environment injection from a managed secret store (for example Azure Key Vault) or the platform's secret mechanism |

- Never commit connection strings, signing keys, client secrets or certificates.
- Do not copy user secrets into a container image.
- Rotate anything that was exposed, then remove it from history.
- Log key names and presence, never values.
- `appsettings.json` holds non-secret defaults; `appsettings.{Environment}.json` must not hold secrets either.

## Headers and transport

- `UseHttpsRedirection` and `UseHsts` outside development; HSTS only after HTTPS is confirmed.
- Add `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` and frame protection deliberately; avoid duplicating headers already set by a proxy.
- Behind a proxy, forwarded headers must be trusted only from known proxies so scheme and host are correct for redirects and origin checks.

## Verification

- POST without token/with cross-site `Origin` → 400; with token/same-origin → success.
- Restart and second instance → existing cookie still valid.
- Preflight from a disallowed origin → no CORS grant; allowed origin → correct headers.
- Secret scan of the repository and image history → clean.
