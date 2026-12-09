# Auth and webhooks

## When to load this reference

Load when choosing a token type or OAuth grant, debugging a `401`/`ACCESS_DENIED`, auditing scopes, or implementing a webhook receiver.

## Token model

Every Admin API request carries an access token in `X-Shopify-Access-Token`. The token identifies the app and carries the granted scopes. There are three token families:

| Token | Lifetime | Use |
|---|---|---|
| Offline | Non-expiring (legacy) or expiring | Background jobs, webhooks, server-to-server work with no user session |
| Online | 24 hours or until admin logout | Interactive work attributed to a staff member |
| Delegate | Inherits the parent's remaining lifetime | A subsystem with fewer scopes than the whole app |

Expiring offline tokens last one hour (`expires_in` 3600) and come with a rotating refresh token valid for 90 days when issued. Opaque tokens begin `shpat_`; delegate tokens begin `shppa_`. Read lifetimes from the response rather than hard-coding them.

Policy at the check date: public apps must use expiring offline tokens. Apps created on or after 2026-12-01 must use them from the start. Public apps still on non-expiring tokens are delisted from 2027-01-01 and have Admin API requests rejected from 2027-04-01.

## Grants

- **Token exchange** (`urn:ietf:params:oauth:grant-type:token-exchange`): embedded apps exchange an App Bridge ID token for an access token at `POST https://{shop}.myshopify.com/admin/oauth/access_token`.
- **Authorization code grant**: standalone apps redirect the merchant to Shopify and exchange the returned code.
- **Client credentials**: server-side integrations acting on stores in their own organization, optionally with a signed client assertion for application-only tokens.

Most apps built with Shopify CLI use managed installation and never implement the authorization redirect themselves. Use the official library or template rather than hand-rolling OAuth.

## ID tokens versus access tokens

An ID token (formerly session token) is a short-lived JWT from App Bridge. It authenticates the user, carries no permissions, and is never sent to a Shopify API. It expires one minute after issue. Validate it before exchanging it:

| Claim | Check |
|---|---|
| `exp` | In the future |
| `nbf` | In the past |
| `aud` | Equals the app's client ID |
| `iss` | Exactly `https://{shop}.myshopify.com/admin` |
| `dest` | Exactly `https://{shop}.myshopify.com` |

Verify the HS256 signature with the client secret and reject failures with `401` before calling the token endpoint.

## Scopes

- Request the minimum. A write scope implies read for the same resource.
- `read_orders` covers the last 60 days; `read_all_orders` extends it but grants nothing on its own and needs approval.
- Some scopes need Shopify approval, are B2B-only, or are Plus-only.
- Protected customer data requires separate approval.
- Declaring a scope is not receiving it. Query `currentAppInstallation { accessScopes { handle } }` to see what the installation actually granted.

## Webhook subscriptions

Declare topics in `shopify.app.toml` or create them through the Admin API. Delivery targets are an HTTPS URL, Google Pub/Sub, or Amazon EventBridge. Each subscription is per topic and destination; multiple subscriptions for one topic produce multiple deliveries.

Delivery headers include:

```text
X-Shopify-Topic
X-Shopify-Hmac-Sha256
X-Shopify-Webhook-Id
X-Shopify-Event-Id
X-Shopify-Triggered-At
X-Shopify-API-Version
```

## Verification procedure

1. Read the raw request body as bytes before any JSON parser runs.
2. Compute `base64(HMAC-SHA256(client_secret, raw_body))`.
3. Decode the header value and compare with a timing-safe function.
4. Reject mismatches with `401` and do not process the payload.
5. Deduplicate on `X-Shopify-Webhook-Id`; use `X-Shopify-Event-Id` to correlate deliveries from one merchant action.
6. Enqueue the payload and return `200` quickly.

Shopify has a one-second connection timeout and a five-second timeout for the whole request. Non-2xx responses are errors. Failed deliveries are retried eight times over four hours; after eight consecutive failures a subscription created through the Admin API is deleted.

## Operational rules

- Webhooks are not guaranteed and not ordered. Use `X-Shopify-Triggered-At` or payload timestamps to resolve order, and run a reconciliation job that fetches changes since the last run.
- Enforce HTTPS with a valid certificate.
- Keep the client secret server-side; rotate it deliberately and expect HMAC digests to keep using the old secret for up to an hour after rotation.
- In development the tunnel URL changes; use a relative webhook path so the subscription does not need constant updates.
- Log topic, shop, delivery ID and status. Never log the payload if it contains customer data, and never log the secret.
