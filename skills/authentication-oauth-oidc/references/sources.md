# OAuth and OIDC sources

## When to load this reference

Load when checking which RFC, OpenID specification or provider document supports a flow, validation or logout claim; when recording review evidence; or when deciding whether a statement is specified, observed in the project or an assumption. Prefer the installed library and the deployed provider configuration over any register entry.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749) | Authorization framework, grant types, code exchange, refresh | October 2012 | 2026-12-07 |
| [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750) | Bearer token transport and error responses | October 2012 | 2026-12-07 |
| [RFC 7636](https://www.rfc-editor.org/rfc/rfc7636) | PKCE challenge/verifier and `S256` | September 2015 | 2026-12-07 |
| [RFC 9700 / BCP 240](https://www.rfc-editor.org/rfc/rfc9700) | Current security BCP: exact redirects, PKCE, mix-up, token replay, implicit/password deprecation | January 2025 | 2026-12-07 |
| [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519) | JWT structure and claims | May 2015 | 2026-12-07 |
| [RFC 8725](https://www.rfc-editor.org/rfc/rfc8725) | JWT validation, algorithm and key handling | April 2020 | 2026-12-07 |
| [RFC 9068](https://www.rfc-editor.org/rfc/rfc9068) | JWT profile for OAuth access tokens | October 2021 | 2026-12-07 |
| [RFC 8414](https://www.rfc-editor.org/rfc/rfc8414) | Authorization server metadata and discovery | June 2018 | 2026-12-07 |
| [RFC 9207](https://www.rfc-editor.org/rfc/rfc9207) | `iss` authorization response parameter and mix-up defense | March 2022 | 2026-12-07 |
| [RFC 8252](https://www.rfc-editor.org/rfc/rfc8252) | Native apps, external user agent and redirects | October 2017 | 2026-12-07 |
| [RFC 7009](https://www.rfc-editor.org/rfc/rfc7009) | Token revocation endpoint | August 2013 | 2026-12-07 |
| [RFC 9126](https://www.rfc-editor.org/rfc/rfc9126) | Pushed authorization requests | September 2021 | 2026-12-07 |
| [RFC 9449](https://www.rfc-editor.org/rfc/rfc9449) | DPoP sender-constrained tokens | September 2023 | 2026-12-07 |
| [RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) | Device authorization grant | August 2019 | 2026-12-07 |
| [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html) | ID token, claims, code flow, validation rules | 1.0 Final | 2026-12-07 |
| [OpenID Connect Discovery 1.0](https://openid.net/specs/openid-connect-discovery-1_0.html) | Issuer metadata and endpoint discovery | 1.0 Final | 2026-12-07 |
| [OIDC RP-Initiated Logout 1.0](https://openid.net/specs/openid-connect-rpinitiated-1_0.html) | `id_token_hint` and post-logout redirect | 1.0 Final | 2026-12-07 |
| [OIDC Back-Channel Logout 1.0](https://openid.net/specs/openid-connect-backchannel-1_0.html) | Logout token and back-channel endpoint | 1.0 Final | 2026-12-07 |
| [Authelia OIDC provider](https://www.authelia.com/configuration/identity-providers/openid-connect/provider/) | Provider role, PKCE enforcement, consent and token settings | 4.39.28 (2026-09-17); docs updated 2026-09-25 | 2026-12-09 |
| [Authelia OIDC clients](https://www.authelia.com/configuration/identity-providers/openid-connect/clients/) | Redirect URI matching, client types, consent mode and PKCE per client | Docs current 2026-12-09 | 2026-12-09 |

Provider-specific behavior belongs to the provider's official documentation, read at its current version. Do not generalize a provider feature to another provider.

## Version statements used in this skill

- **RFC 9700 (January 2025) is the current OAuth security BCP.** It deprecates the implicit grant and forbids the resource-owner password grant, requires exact redirect URI matching, requires PKCE for public clients and recommends it for confidential clients, requires CSRF protection, and describes mix-up defenses. It does not replace the base protocol; read it with RFC 6749.
- **PKCE `S256` is the only method that does not expose the verifier in the authorization request.** RFC 7636 still defines `plain`, but RFC 9700 tells clients to use a method that does not expose the verifier. Treat `plain` as legacy.
- **OpenID Connect Core 1.0 dates from 2014 and is still the base OIDC specification.** Later specs (RP-Initiated Logout, Back-Channel Logout, Front-Channel Logout, Session Management) extend it. A provider may support only a subset.
- **RFC 9207 issuer identification is a mix-up defense, not universal.** If the provider does not send `iss`, use a distinct redirect URI per issuer or a stored expected issuer with ID token `iss` comparison.
- **RFC 9068 defines `typ: at+jwt` for JWT access tokens.** Not every provider issues JWT access tokens, and not every JWT access token follows RFC 9068. Validate against the provider's documented format.
- **JWKS caching and rotation are implementation choices.** The specifications define the key set format, not the cache TTL or refresh policy. A bounded TTL plus refresh on an unknown `kid` is practice, not a spec mandate.
- **PAR, JAR/JARM, DPoP, mTLS and token exchange are optional.** They appear in provider metadata when supported. Adopt only with provider confirmation and a named threat.
- **Authelia's OIDC provider role is an open beta (4.39.28, 2026-09-17).** It is OpenID Certified, but it implements only the provider role. Its consent default is `auto` (explicit unless a pre-configured duration is set), and its access tokens are opaque unless JWT access tokens are explicitly enabled. Treat these as provider behavior to verify, not as universal OIDC rules.

## How to use sources

1. **Prefer the project.** Read the registered redirect URIs, the deployed issuer, the client authentication method and the library version before citing documentation.
2. **Cite the claim, not the topic.** Name the section or parameter that supports the specific statement.
3. **Separate specified, observed and assumed.** Label the third and do not present it as a provider guarantee.
4. **Do not launder an example.** A documentation snippet is not evidence that this client registration, callback or logout flow works. Test it.
5. **Do not cite a page you did not open.** If a source is unreachable, keep the claim unverified.
6. **Record the access date.** Specifications are stable, but provider docs and library behavior change.
7. **Prefer primary guidance.** The RFC or OpenID specification decides protocol semantics; the provider decides what it implements; the library decides its API.

## What this skill does not source

- Password hashing, reset, MFA and recovery: use `authentication-credentials`.
- Local session cookie, expiry, rotation and device management: use `authentication-sessions`.
- Role, permission and tenant policy: use `authentication-authorization`.
- Native app storage and biometric gating: use `authentication-mobile-auth`.
- A specific managed provider's SDK, tenant or organization model: use `identity-providers-integration`.
- Client credentials, API keys and workload identity: use `authentication-service-auth`.
- Legal or regulatory conclusions: the project's compliance owner.

## Sources

- IETF, RFC 6749 (October 2012), RFC 6750 (October 2012), RFC 7009 (August 2013), RFC 7519 (May 2015), RFC 7636 (September 2015), RFC 8252 (October 2017), RFC 8414 (June 2018), RFC 8628 (August 2019), RFC 8725 (April 2020), RFC 9068 (October 2021), RFC 9126 (September 2021), RFC 9207 (March 2022), RFC 9449 (September 2023) and RFC 9700 (January 2025). https://www.rfc-editor.org/ — accessed 2026-12-07.
- OpenID Foundation, *OpenID Connect Core 1.0*, *Discovery 1.0*, *RP-Initiated Logout 1.0* and *Back-Channel Logout 1.0*, final specifications. https://openid.net/specs/ — accessed 2026-12-07.
- OWASP, *OAuth 2.0 Cheat Sheet* and *JSON Web Token Cheat Sheet*, living pages. https://cheatsheetseries.owasp.org/ — accessed 2026-12-07.
