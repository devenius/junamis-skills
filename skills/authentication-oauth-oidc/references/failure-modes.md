# OAuth and OIDC failure modes

## When to load this reference

Load when a callback, token validation or logout path is behaving unexpectedly, when a review found a protocol weakness, or when a code or token leak must be handled. Use [flows](flows.md), [validation](validation.md) and [tokens-and-logout](tokens-and-logout.md) for the corresponding controls.

## Diagnosis table

| Symptom | Likely cause | Immediate action | Durable fix |
|---|---|---|---|
| Access token appears in the URL or history | Implicit flow or token in a query | Stop issuing there; shorten token lifetime | Code + PKCE; tokens only in headers or server-side |
| Callback accepts any `redirect_uri` | Reflection instead of exact match | Reject all but the registered URI | Exact allowlist per environment and a negative test |
| Login CSRF or fixed callback | Missing, static or reusable `state` | Invalidate outstanding transactions | Random, bound, single-use state |
| Code can be replayed | Code not single-use or exchange retried | Revoke tokens issued from the code | Enforce single use and revoke the family on reuse |
| `plain` PKCE accepted | Downgrade allowed | Require `S256` | Reject a verifier without a challenge |
| App trusts `email` or `role` from a decoded token | No signature/claim validation | Disable the mapping; force re-login | Verify signature, issuer, audience, expiry and nonce |
| `alg: none` or a symmetric key accepted | Algorithm taken from the token | Reject the token type | Explicit allowlist and library safe defaults |
| Keys fetched from the token | `jku`/`x5u` trusted | Block outbound fetch to token-provided URLs | Pin discovery; look up only by `kid` |
| All logins fail after provider key rotation | JWKS cached forever, unknown `kid` not refreshed | Refresh the cache once | TTL cache, bounded refresh on unknown `kid`, alert |
| Token from another provider validates | Issuer not checked | Reject; audit sessions created from it | Exact issuer match and mix-up defense |
| Shared callback sends code to the wrong IdP | No issuer binding | Disable multi-IdP on the callback | Store expected issuer; verify `iss` (RFC 9207) |
| Logout leaves the app logged in | Only the provider session was ended | Invalidate local sessions | Local logout plus RP-initiated/back-channel logout |
| Back-channel logout endpoint accepts forged posts | No signature, issuer or audience check | Disable the endpoint | Validate all logout-token claims; reject `nonce`; replay cache |
| Existing account taken over via provider email | Auto-link on unverified email | Unlink; notify; force reset | Link on `iss` + `sub` or verified email with confirmation |
| Tokens in APM or error tracker | Header/body logging | Purge and rotate refresh tokens | Redaction at logger and proxy; no-store responses |

## Leaked code or token

1. **Stop.** Do not copy the value into a ticket, chat or test.
2. **Classify.** An authorization code is short-lived but single-use; an access token is bearer authority; a refresh token is long-lived; a client secret or private key is the client's identity.
3. **Contain.** Revoke the refresh family and the grant, rotate the client secret or key, and invalidate local sessions created from the token.
4. **Search.** Check logs, analytics, `Referer` targets, browser history, support exports and CI artifacts for the value and related tokens.
5. **Notify.** Tell the identity owner and, where required, the security/privacy owner. Record the exposure window.
6. **Fix the path.** Add redaction, remove token-in-URL behavior, and add a test or scanner that catches the same leak.

Deleting the log line does not make a leaked token safe. Treat it as compromised and rotate.

## Login and linking traps

- **Email as the primary key.** Email changes, is recycled by providers and can be unverified. Key local accounts on `(iss, sub)`.
- **Automatic linking on first login.** An attacker who controls a provider account with the victim's email inherits the local account. Require an authenticated session and confirmation.
- **No unlink path.** A user who loses a provider is stuck. Support unlinking while preserving at least one login method.
- **Provider role claims as authorization.** A provider group or role is an assertion. Map it deliberately and re-check local policy; do not grant admin from an unverified claim.
- **Identity from the access token.** An access token is for an API audience, not proof of who the user is to this client. Use the ID token for identity and validate it.
- **Cross-environment client reuse.** A staging client with production redirect URIs, or one client id everywhere, weakens isolation. Register per environment.

## Migration traps

- Switching a SPA to code + PKCE while the old implicit client stays registered leaves the weak path open. Remove the old registration after cutover.
- A wildcard redirect URI registered "temporarily" tends to survive. Add it to the review checklist and alert on any non-exact registration.
- Changing the issuer (for example adding a trailing slash) invalidates every token check. Pin exactly and test the deployed value.
- Moving token storage from `localStorage` to a cookie without CSRF protection trades XSS for CSRF. Add origin/Fetch Metadata checks or a token.
- Changing library defaults for `state`, `nonce` or PKCE can silently disable a check. Assert the request and callback behavior in an integration test.
- Testing against a production tenant can create or modify real accounts. Use a dedicated test client and synthetic users.

## Blocked or unverified work

Report rather than guess:

- Provider capability you could not confirm (PAR, DPoP, back-channel logout, refresh rotation).
- Deployed redirect URI, issuer or client registration you could not read.
- A library that hides validation behind an opaque helper.
- A test tenant that is unavailable.

State the gap, the residual risk and what access would close it. Never present an unrun check as passed.

## Sources

- RFC 9700 (BCP 240), *Best Current Practice for OAuth 2.0 Security*, January 2025. https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-07.
- RFC 8725, *JSON Web Token Best Current Practices*, April 2020. https://www.rfc-editor.org/rfc/rfc8725 — accessed 2026-12-07.
- OpenID Connect Core 1.0, §3.1.3.7 and §5. https://openid.net/specs/openid-connect-core-1_0.html — accessed 2026-12-07.
- OpenID Connect Back-Channel Logout 1.0. https://openid.net/specs/openid-connect-backchannel-1_0.html — accessed 2026-12-07.
- OWASP, *OAuth 2.0 Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/OAuth2_Cheat_Sheet.html — accessed 2026-12-07.
