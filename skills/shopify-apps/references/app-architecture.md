# App architecture

## When to load this reference

Load when scaffolding an app, choosing between embedded and standalone, implementing authentication, or debugging a session/token problem.

## App shapes

| Shape | Runs where | Distribution | Backend |
|---|---|---|---|
| Embedded app | Inside the Shopify admin iframe, with App Bridge | Public or custom | Your server |
| Standalone app | Outside the admin | Public or custom | Your server |
| Extension-only app | Shopify-hosted surfaces, no backend | Custom only | None; uses Direct API access |

An extension is not an app. It is a mechanism by which an app adds features to defined Shopify UI surfaces, and an app with extensions still obeys the same authentication and rate-limit rules.

## Embedded app authentication

1. App Bridge issues an ID token (JWT, one-minute lifetime) to the frontend.
2. The frontend sends it to your backend.
3. The backend validates it, then exchanges it at `POST https://{shop}.myshopify.com/admin/oauth/access_token` for an access token.
4. The backend calls the GraphQL Admin API with `X-Shopify-Access-Token`.

ID token validation, if you do not use a template:

| Check | Rule |
|---|---|
| Signature | HS256 with the app client secret |
| `exp` | In the future |
| `nbf` | In the past |
| `aud` | The app's client ID |
| `iss` | `https://{shop}.myshopify.com/admin` exactly |
| `dest` | `https://{shop}.myshopify.com` exactly |

Reject failures with `401` before the token exchange. Do not cache ID tokens; fetch one per exchange.

## Grants

| Situation | Grant |
|---|---|
| Embedded app built with Shopify CLI | Token exchange (managed installation) |
| Embedded app without a template | Token exchange, implemented directly |
| App runs outside the admin | Authorization code grant |
| Server-side integration on your own stores | Client credentials |
| Background work on installed stores | Client credentials with a client assertion, or offline token |

## Token types

- **Offline**: persists across sessions; default; used for webhooks, jobs and server-to-server work. Expiring offline tokens last one hour with a 90-day rotating refresh token and are mandatory for public apps and for apps created on or after 2026-12-01.
- **Online**: tied to a staff member; 24 hours or until admin logout; permissions are the intersection of app scopes and user permissions. Cache per user.
- **Delegate**: derived from an offline token with a subset of scopes for a subsystem; inherits the remaining lifetime.

Opaque tokens start `shpat_`; delegate tokens start `shppa_`. Refresh rotates tokens: store the new access and refresh tokens, and never run a refresh and a fresh token acquisition for the same store concurrently.

## Embedded UI rules

- Use the latest App Bridge.
- Function without third-party cookies or local storage, including incognito.
- Never render merchant workflows before OAuth completes.
- Redirect to the app UI after the merchant approves access.
- On reinstall, authenticate immediately before restoring old workflows.
- Do not launch the Max modal without merchant interaction, and not from the navigation menu.

## Backend boundaries

- Hold the Admin access token on the server, never in an extension bundle.
- Expose narrow, authorized routes for extensions rather than a general Admin proxy.
- Treat the shop domain as untrusted until derived from a verified token.
- Encrypt tokens at rest, scope them per shop, and delete or redact them on uninstall per policy.
- Return a small, typed error to the extension and log the details server-side without customer data.

## Webhooks

Register topics in `shopify.app.toml` or the Admin API. Verify HMAC over the raw body, dedupe by `X-Shopify-Webhook-Id`, respond `200` within the five-second request timeout, and enqueue the work. Include mandatory compliance topics in the app configuration before submission. Reconciliation jobs are still required because delivery is not guaranteed.

## Multi-store and multi-tenant

An app installed on many stores must key every stored token, cache entry, job and webhook by shop. Never reuse one store's session for another, and never let a request body select the shop. If the app serves multiple merchants, isolate their data as you would any multi-tenant system.

## Checklist

- App type and distribution recorded.
- Latest App Bridge; incognito test passes.
- ID token claims validated.
- Token type matches each workload.
- Refresh and rotation handled.
- Scopes minimal and verified.
- Secrets server-side, tokens encrypted.
- Webhooks verified, deduped and reconciled.
- Uninstall/redaction path implemented.
