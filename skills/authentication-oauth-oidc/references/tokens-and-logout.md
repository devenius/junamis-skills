# Token storage, refresh and logout

## When to load this reference

Load when deciding where access, refresh and ID tokens live, designing refresh rotation or revocation, or implementing RP-initiated or back-channel logout. Coordinate with `authentication-sessions`, which owns the local session after the protocol exchange.

## Token storage by client

| Client | Access token | Refresh token | ID token |
|---|---|---|---|
| SPA | Memory, or a hardened `HttpOnly` cookie issued by a backend | Prefer a backend-for-frontend with an `HttpOnly` cookie; avoid browser storage | Keep only what the UI needs; do not persist long-term |
| Server-rendered web | Server-side session or encrypted store | Server-side, encrypted, keyed to the session | Server-side for claims; expose only needed fields |
| Native app | OS keychain/keystore through `authentication-mobile-auth` | Keychain/keystore, rotation, single-flight | In memory or secure storage as needed |
| Confidential service | In-memory per request; no durable cache unless scoped | Only if the grant uses it; protect as a secret | Not used for its own identity |

Rules:

- Never put tokens in a URL query, fragment, page title, analytics event or error message.
- Do not put tokens in `localStorage` or `sessionStorage` without explicitly accepting XSS exposure; a successful XSS reads them. `HttpOnly` cookies remove script access but require CSRF protection.
- If a backend-for-frontend holds tokens, the browser holds only a session cookie and the backend attaches the access token to API calls.
- Encrypt refresh tokens at rest with a key from the secret manager; store only the minimum metadata.
- Scope tokens to the API audience in use. Do not pass the ID token downstream as an access credential.

## Token transport

- Use the `Authorization: Bearer` header to APIs. Do not accept a token from a query parameter in new code.
- Set `Cache-Control: no-store` on token responses and any page that reflects them.
- Redact `Authorization`, `code`, `access_token`, `refresh_token`, `id_token` and `state` at proxies, loggers, APM and error trackers.
- Do not include the callback URL with its query in the `Referer`; use a restrictive referrer policy and avoid third-party content on the callback page.
- Keep codes and tokens out of browser history by exchanging the code server-side and redirecting to a clean URL.

## Refresh rotation

Refresh tokens are long-lived credentials. For public clients, RFC 9700 requires sender-constraining or rotation.

| Step | Behaviour |
|---|---|
| Issue | Bind the refresh token to the client, subject, session family and scopes |
| Store | Hash or encrypt server-side; record issued, last used, expiry and family id |
| Use | Rotate on every refresh: issue a new token and invalidate the old one |
| Reuse | If an already-used token is presented, treat the family as compromised: revoke all descendants and require re-authentication |
| Concurrency | Allow a short grace window for legitimate parallel requests, or use a single-flight refresh in the client; document the choice |
| Expiry | Absolute lifetime plus idle expiry; do not extend indefinitely |
| Revocation | Revoke on logout, password change, MFA reset, account disable, unlink and suspected compromise |

A grace window must not make reuse detection meaningless. Prefer a few seconds and a bounded number of uses, and alert on repeated reuse rather than silently accepting it.

If the provider does not rotate, the client must still be able to revoke, and the refresh token should be sender-constrained (DPoP or mTLS) or kept server-side.

## Revocation

| Trigger | Revoke |
|---|---|
| User logout | Refresh token and provider session if supported; always the local session |
| Logout everywhere | All refresh families and local sessions for the user |
| Password or MFA change | Other refresh tokens and sessions per the invalidation policy |
| Account disable/delete | All tokens and sessions; call the provider's revocation endpoint |
| Provider account unlink | Tokens obtained for that link |
| Suspected token theft | The whole refresh family, then re-authenticate |

Use the provider's revocation endpoint where it exists (`/revoke`, RFC 7009) with client authentication. Revocation is best-effort: if the endpoint fails, revoke locally, alert, and do not leave the session valid by default.

## RP-initiated logout

OpenID Connect RP-Initiated Logout ends the provider session and returns the user to the application.

```
GET /logout
  ?id_token_hint=<ID token>
  &post_logout_redirect_uri=<exact registered URI>
  &state=<optional, bound and validated>
```

- Register the post-logout URI exactly, per environment.
- Send `id_token_hint` where supported so the provider can identify the session; do not send a token in a place that gets logged.
- Validate the returned `state` if used.
- Clear the local session before or immediately after redirecting, so a provider failure does not leave a usable local session.
- The provider may keep other sessions or other applications alive. Provider logout is not "log out of every app".

## Back-channel logout

Enterprise SSO often uses OpenID Connect Back-Channel Logout: the provider posts a signed logout token to the application's back-channel endpoint.

| Check | Rule |
|---|---|
| Transport | `POST`, `application/x-www-form-urlencoded`, `logout_token` parameter |
| Signature | Verify with the provider's JWKS; algorithm allowlist |
| Issuer | Exact configured issuer |
| Audience | This client's `client_id` |
| Events | `events` contains `http://schemas.openid.net/event/backchannel-logout` |
| Subject | `sub` and/or `sid` identify the session to terminate |
| Prohibited claims | Reject a token containing `nonce` |
| Replay | Use `jti` with a short cache; reject duplicates |
| Response | `200` on success, `400` on a bad request; no redirect and no HTML |

On success, terminate every local session matching `sub`/`sid`. Do not create a session, do not trust the token for authorization, and rate-limit the endpoint. If the provider supports only front-channel logout, document that iframe-dependent behavior is unreliable.

## Local session invalidation

Protocol logout and local logout are separate:

1. Delete or mark the local session and clear the cookie with matching attributes.
2. Revoke refresh tokens and, where possible, the provider grant.
3. Record the logout reason and provider, without tokens.
4. Propagate "log out everywhere" through the session store, not just the current browser.
5. Test that a copied session cookie and a copied refresh token both fail after logout.

## Operational notes

- Refresh thundering herds: use jitter and single-flight per session; a fleet-wide refresh at the same second is a self-inflicted outage.
- Provider outage: define whether existing sessions continue, whether refresh fails closed, and how the user is told. Do not extend token lifetime silently.
- Key rotation: refresh-token encryption keys and client keys need a rotation plan with overlap.
- Monitoring: count refresh success, reuse detection, revocation failures and logout callbacks by provider. Never label with a token or subject.

## Review checklist

- [ ] Token storage matches the client type and the XSS/CSRF tradeoff is stated.
- [ ] No token appears in a URL, log, analytics event or error response.
- [ ] Refresh tokens are rotated, bound and stored encrypted or hashed.
- [ ] Reuse revokes the family; a documented grace window does not defeat it.
- [ ] Revocation triggers are wired to credential and account events.
- [ ] RP-initiated logout uses `id_token_hint` and an exact post-logout URI.
- [ ] Back-channel logout validates signature, issuer, audience, events, subject and replay.
- [ ] Local sessions are invalidated regardless of provider behavior.
- [ ] Logout and refresh are tested with copied credentials.

## Sources

- RFC 6749, *The OAuth 2.0 Authorization Framework*, October 2012, §1.5 and §6 (refresh). https://www.rfc-editor.org/rfc/rfc6749 — accessed 2026-12-07.
- RFC 7009, *OAuth 2.0 Token Revocation*, August 2013. https://www.rfc-editor.org/rfc/rfc7009 — accessed 2026-12-07.
- RFC 9700 (BCP 240), January 2025, §2.2.2 and §4.14. https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-07.
- OpenID Connect RP-Initiated Logout 1.0. https://openid.net/specs/openid-connect-rpinitiated-1_0.html — accessed 2026-12-07.
- OpenID Connect Back-Channel Logout 1.0. https://openid.net/specs/openid-connect-backchannel-1_0.html — accessed 2026-12-07.
- OWASP, *JSON Web Token Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html — accessed 2026-12-07.
