# Sessions, CSRF and tokens

## When to load this reference

Load when identity is carried between requests: choosing Sanctum versus Passport, debugging logouts or 419 pages, or reviewing cookie flags and CSRF exclusions.

## Choose the mechanism

| Client | Mechanism | Guard | CSRF |
|---|---|---|---|
| First-party SPA, same top-level domain | Sanctum SPA cookie auth | `auth:sanctum` + `statefulApi()` | Yes, via the stateful web middleware |
| First-party mobile / CLI | Sanctum personal access token | `auth:sanctum` | No ambient cookie, no CSRF |
| Third-party developers, OAuth2 grants | Passport | `auth:api` (passport driver) | No ambient cookie |
| Server-rendered web login | Session guard | `auth` | Yes |

- Sanctum is two features: cookie-session SPA auth and hashed API tokens. You may use one or both.
- Passport is a full OAuth2 server (authorization code, PKCE, client credentials, device, password). Use it only when a real delegated-authorization need exists.
- Do not authenticate your own SPA with API tokens; use Sanctum's session flow.
- Sanctum token abilities are checked with `tokenCan`/`tokenCant` and the `abilities`/`ability` middleware.

## Session configuration

Read `config/session.php` and the deployed cookie:

| Key | Production expectation |
|---|---|
| `driver` | Shared store (Redis, database) for multiple instances |
| `lifetime` | Matches the product's idle policy |
| `encrypt` | Decide deliberately; encrypted cookies cost CPU |
| `secure` | `true` under HTTPS |
| `http_only` | `true` so JavaScript cannot read the cookie |
| `same_site` | `lax` by default; `none` only with `secure` and a cross-site need |
| `domain` | The correct parent domain for the SPA cookie |

## Regeneration and invalidation

- On login: `$request->session()->regenerate()` (Laravel's session login migrates the session, but custom flows must do it explicitly).
- On logout: `$request->session()->invalidate(); $request->session()->regenerateToken();` and revoke the token for API clients.
- On password change: invalidate other sessions/tokens where the app supports it.
- Regenerate the CSRF token whenever the session identity changes.

## CSRF

- Cookie-authenticated state-changing routes need CSRF. Laravel's web middleware provides it.
- The token is delivered in a cookie (`XSRF-TOKEN`) and sent back in a header (`X-XSRF-TOKEN`); Blade forms use `@csrf`.
- Sanctum SPA: call `/sanctum/csrf-cookie` first, then send credentials and the header.
- Exclusions must be narrow and only for routes authenticated by a token or signature (webhooks, server-to-server). Never exclude a browser route.
- Laravel 13's `PreventRequestForgery` adds origin-aware verification; older apps use the prior middleware name. Verify the installed class and the exclusion API in `bootstrap/app.php`.

## Token hygiene

- Set an expiry (`sanctum.expiration` or per-token), least-privilege abilities, and revoke on logout, device loss and password change.
- Tokens are hashed at rest; treat the plaintext as a password shown once.
- Passport keys (`oauth-private.key`, `oauth-public.key`) and client secrets are secrets; do not commit them.
- Prune expired tokens on a schedule.

## Failure patterns

| Symptom | Cause | Fix |
|---|---|---|
| 419 on POST | Missing/expired CSRF token or wrong cookie domain | Send the token, fix `domain`/`same_site` |
| SPA not authenticated | `statefulApi()` missing or wrong stateful domain | Configure stateful domains and CORS credentials |
| Logout keeps working | Token or session not revoked | Invalidate session, delete token |
| Random logouts | Per-instance session store | Shared driver |
| Session fixed | ID not regenerated at login | `regenerate()` |
| `tokenCan` always true | SPA request, not a token | Understand the first-party behavior; still check policies |
| CSRF excluded globally | Blanket exclusion | Narrow to signed/token routes |

## Verification

- A cookie trace across login, logout and password change.
- A forged request without a token returns 419; with a token succeeds.
- A token test: valid ability succeeds, missing ability denied, revoked token 401.
- Cross-instance read of a session.
