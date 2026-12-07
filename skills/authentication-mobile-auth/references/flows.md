# Native sign-in flows and redirects

## When to load this reference

Load when you are choosing how a mobile app sends the user to an identity provider, building the authorization request and PKCE exchange, registering redirect URIs, or deciding whether a custom scheme, universal link or app link is acceptable.

## Flow decision table

| Caller situation | Use | Do not use |
|---|---|---|
| Third-party provider, iOS or Android | Authorization code + PKCE in the system browser: `ASWebAuthenticationSession` on iOS, Custom Tabs on Android | Embedded `WebView`, app-owned password form, implicit flow |
| Provider publishes a trusted native SDK | That SDK, provided its login surface is isolated from app code and uses an approved user agent | An SDK that collects the provider password inside the app |
| First-party authorization server | Authorization code + PKCE, same redirect discipline as a third party | Resource Owner Password Credentials, implicit flow |
| Device without a usable browser (TV, CLI, kiosk) | Device authorization grant with a user code and a short-lived device credential | Copying a refresh token to the device manually |
| Legacy app with a custom scheme only | PKCE, exact path validation, short code lifetime, staged migration to HTTPS links | Accepting any inbound URL as a successful callback |

The app is a **public client**. It cannot keep a client secret, and a value embedded in the binary is extractable. PKCE substitutes for a secret during code exchange; it does not authenticate the app to the user and does not stop a malicious app from receiving a code delivered to a shared custom scheme.

## Authorization code with PKCE

1. Generate a fresh, high-entropy `state`, PKCE `code_verifier` and `code_challenge = BASE64URL(SHA256(verifier))` for one attempt. Keep the verifier and state in memory or secure storage, never in a URL.
2. Build the authorization request with `response_type=code`, `client_id`, exact `redirect_uri`, `scope`, `state`, `code_challenge` and `code_challenge_method=S256`. Use the issuer metadata or provider documentation for the endpoint; do not hard-code a discovered endpoint that the provider may move.
3. Open the request in the system browser or a trusted native SDK. The user authenticates directly with the provider; the app never sees the provider password.
4. Receive an authorization response on the registered redirect. A success carries `code` and `state`; an error carries `error`, optional `error_description` and `state`.
5. Reject the response unless scheme, host, path and `state` match the pending attempt exactly. Treat a missing or duplicate pending attempt as a failure, not as a reason to guess.
6. Exchange the code once at the token endpoint over TLS, sending `grant_type=authorization_code`, `code`, exact `redirect_uri`, `client_id` and `code_verifier`.
7. Discard the verifier and state after the exchange, whether it succeeded or failed. A retry needs a new authorization request, not a replay of the old code.
8. Validate the token response shape and store only what the app needs. The server, not the app, is the authority for API authorization.

PKCE verifies that the client exchanging the code started the request. It does not help if the attacker also obtained the verifier, or if the legitimate app never receives the code.

## Request binding rules

| Parameter | Rule | Common mistake |
|---|---|---|
| `state` | Fresh per attempt, high entropy, compared in constant time, single use | Constant value, missing on error responses, stored globally |
| `code_verifier` | 43–128 unreserved characters from a cryptographic random source; one per attempt | Short or predictable verifier, reused across attempts, derived from device ID |
| `code_challenge_method` | `S256` | `plain`, or a provider default assumed to be `S256` |
| `redirect_uri` | Exact string registered and sent in both request and exchange | Wildcards, path traversal, a different host at exchange time |
| `scope` | Minimum needed; request offline access only when refresh is actually required | Broad scopes copied from a sample |
| `nonce` (OIDC) | Fresh per request when an ID token is requested; validated by the client or server that consumes it | Treated as a substitute for `state` |
| Issuer | Recorded and checked if the provider supports issuer identification | Assuming any response on the redirect belongs to the intended tenant |

## User-agent boundaries

| Surface | Who can read the credential | Verdict |
|---|---|---|
| System browser / `ASWebAuthenticationSession` / Custom Tabs | Provider page and browser process; app receives only the redirect | Preferred for third-party sign-in |
| Provider native SDK using an isolated browser session | Provider SDK and OS; app receives the result | Acceptable after dependency review |
| Embedded `WebView` controlled by the app | App code can inject scripts, read fields and observe cookies | Reject for provider credentials |
| App-owned login form | App receives the password directly | Reject for provider accounts; first-party password collection needs a separate risk decision |

Custom Tabs and `ASWebAuthenticationSession` share cookies with the user's browser, which enables single sign-on but also means a shared device may already hold a provider session. Do not treat the absence of a password prompt as proof that the current person is the account owner.

## Redirect types

| Type | Verification | Residual risk | Required control |
|---|---|---|---|
| Universal link (iOS) | Associated domains entitlement plus an `apple-app-site-association` file served over HTTPS | Misconfigured association, a path also used by marketing links | Exact host and path allowlist; validate the full URL before exchange |
| Android app link | `android:autoVerify` plus `assetlinks.json` on the HTTPS host | Verification failure silently falls back to browser or chooser | Check the resolved handler on the supported API levels; validate path |
| Custom scheme | None; any app may claim it | Another app receives the code or tricks the user | Prefer HTTPS; if unavoidable, use PKCE, short code lifetime, exact path and a migration plan |
| Loopback | Local listener on `127.0.0.1` | Any local process can connect | Development builds only; never ship |
| Provider-hosted callback | Provider-side redirect to the registered URI | Open redirect or a provider tenant mismatch | Validate `state`, issuer and exact redirect; do not trust an app-supplied success flag |

A custom scheme is not a secret, an authenticator or a trust boundary. PKCE reduces the value of an intercepted code, but it does not prevent denial of service, code substitution against a careless client, or a phishing flow that returns a code the attacker controls.

## Callback validation checklist

- [ ] The URL arrived through the registered scheme/host/path and not through a generic router or web view.
- [ ] Exactly one pending attempt exists and its `state` matches.
- [ ] The response is not an error, or the error is handled without exchanging a code.
- [ ] No code has already been exchanged for this attempt.
- [ ] The redirect URI sent to the token endpoint is byte-for-byte the one used in the request.
- [ ] The token response is not stored or logged before validation.
- [ ] A failed exchange clears pending state and offers a fresh sign-in, not an automatic loop.

## Provider SDK boundary

A native provider SDK is acceptable when it keeps the provider's credential entry outside app-controlled views, returns a code or tokens through a documented interface, and does not disable platform protections. Record the SDK version, licence, network endpoints and storage behaviour; an SDK that persists tokens somewhere you did not choose defeats the storage design.

## Version-dependent notes

- `ASWebAuthenticationSession` presentation context, cookie sharing and callback behaviour vary by iOS version.
- Android Custom Tabs availability and app-link verification vary by API level and browser.
- Provider support for issuer identification, PAR, DPoP and refresh rotation varies by tenant and plan; confirm current documentation and record the date checked.

## Sources

- IETF RFC 8252, *OAuth 2.0 for Native Apps*, October 2017 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8252
- IETF RFC 7636, *Proof Key for Code Exchange by OAuth Public Clients*, September 2015 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc7636
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- IETF RFC 9207, *OAuth 2.0 Authorization Server Issuer Identification*, March 2022 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9207
- Apple, *Supporting universal links in your app* (current SDK documentation; checked 2026-12-07): https://developer.apple.com/documentation/xcode/supporting-universal-links-in-your-app
- Android, *App Links* (current documentation; checked 2026-12-07): https://developer.android.com/training/app-links
- OWASP, *Mobile Application Security Verification Standard (MASVS)*, current edition at access (checked 2026-12-07): https://mas.owasp.org/MASVS/
