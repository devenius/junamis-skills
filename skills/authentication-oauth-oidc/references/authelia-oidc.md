# Authelia as an OIDC provider

## When to load this reference

Load when the authorization server is Authelia's OpenID Connect 1.0 provider, when a relying party works against one environment but redirects or consent fail against another, or when you must decide what Authelia guarantees before trusting its tokens. This reference covers the provider side a relying party sees; the general flow and validation rules stay in [flows](flows.md) and [validation](validation.md).

## What Authelia is in this role

- Authelia is an authentication and authorization server that extends a reverse proxy. Its OIDC **provider** role is an open beta feature, and Authelia is OpenID Certified for the protocol. It does not implement the OIDC **relying-party** role; you integrate an application against Authelia, not the reverse. (Authelia 4.39.28, released 2026-09-17; provider docs updated 2026-09-25.)
- The provider is configured in static YAML under `identity_providers.oidc`, not a web GUI. Registered applications are entries in `identity_providers.oidc.clients`.
- `hmac_secret` signs the provider's JWTs and `jwks` holds the issuer keys; at least one RSA key with `RS256` is required. Treat both as secrets and back them up with the database. A rotated `hmac_secret` or signing key invalidates tokens signed with the old one.

## Client registration

| Setting | Relying-party consequence |
|---|---|
| `client_id` | Must exactly match the RP's value; unique, at most 100 characters of RFC 3986 unreserved characters. |
| `client_secret` | Must match the RP's secret. A confidential client needs one; a `public: true` client must have a blank secret. |
| `redirect_uris` | Exact, case-sensitive allowlist. The URI must include an `http` or `https` scheme; any unlisted callback fails authorization. |
| `scopes` | Only what the client needs; defaults include `openid`, `groups`, `profile`, `email`. Extra scopes may be logged as warnings unless defined. |
| `grant_types`, `response_types` | Keep the defaults (`authorization_code`, `code`) unless there is a documented need; other response types are less secure. |
| `token_endpoint_auth_method` | `client_secret_basic` by default; a key-based method changes how the RP authenticates. |
| `require_pkce`, `pkce_challenge_method` | Set `S256` for public clients. `S256` also enables `require_pkce` for that client. |

## Redirect pitfalls

1. **Trailing slash, port and case are significant.** `https://app.example.com/callback` and `https://app.example.com/callback/` are different registrations.
2. **One URI per environment and purpose.** A staging callback registered in production, or a shared callback across issuers, enables mix-up and code injection.
3. **The provider URL and the browser URL must agree.** If Authelia is published behind a proxy, register the external HTTPS callback, not an internal hostname.
4. **`sector_identifier_uri` changes the `sub`.** Enabling it switches the client to pairwise subject identifiers, so every existing user appears to be a new subject. Treat it as an identity migration, not a config tweak.
5. **A wildcard is not a registration.** Authelia matches listed URIs exactly; do not try to approximate a wildcard with prefixes.

## Consent pitfalls

- `consent_mode` defaults to `auto`: explicit consent unless `pre_configured_consent_duration` is set, in which case it becomes `pre-configured`. Modes are `auto`, `explicit`, `implicit` and `pre-configured`.
- `implicit` consent is not part of the specification and is discouraged, especially for public clients or if a client secret leaks.
- Pre-configured consent is reused only when the subject, client id and requested scopes/audience all match exactly. Adding a scope correctly triggers consent again; do not read that as a regression.
- Consent is a user decision, not an authorization policy. Authelia's `authorization_policy` on a client is separate from the proxy `access_control` rules, and neither replaces the application's own authorization.

## Tokens and validation

- The ID token audience is the client id. Access tokens are opaque by default (`access_token_signed_response_alg: none`); do not assume a JWT access token or parse one without the provider enabling it.
- When access tokens are JWT (RFC 9068), validate them as access tokens, not as identity.
- Validate `iss` against the configured external issuer, use the discovery document and JWKS, enforce an algorithm allowlist and validate `nonce`.
- Authelia's access-control `networks` criteria depend on trustworthy `X-Forwarded-For`; a forged header can skip a factor. See the forwarded-headers guidance in the main skill.

## Review checklist

- [ ] The RP's issuer, client id and secret match the Authelia client entry for this environment.
- [ ] Every callback is registered exactly, over the external HTTPS name.
- [ ] PKCE is `S256`, and the RP rejects a missing verifier.
- [ ] The consent mode is a deliberate choice, and scope changes are expected to re-prompt.
- [ ] The RP validates the ID token and does not treat an opaque access token as a JWT.
- [ ] `hmac_secret`, JWKS keys, session secret, database and encryption key are backed up together.
- [ ] A client-supplied `X-Forwarded-For` cannot change an access-control decision.

## Sources

- Authelia, *OpenID Connect 1.0 Provider* configuration, https://www.authelia.com/configuration/identity-providers/openid-connect/provider/ — page updated 2026-09-25; accessed 2026-12-09.
- Authelia, *OpenID Connect 1.0 Clients* configuration, https://www.authelia.com/configuration/identity-providers/openid-connect/clients/ — accessed 2026-12-09.
- Authelia, *Session* configuration, https://www.authelia.com/configuration/session/introduction/ — accessed 2026-12-09.
- Authelia releases, https://github.com/authelia/authelia/releases — 4.39.28 released 2026-09-17; accessed 2026-12-09.
